import type Database from 'better-sqlite3'
import type { Invoice, InvoiceLine, InvoiceStatus } from '@owsso/studio-types'
import {
  InvoiceCreateSchema,
  InvoiceTransitionSchema,
  InvoiceUpdateSchema,
  canTransitionInvoice,
} from '@owsso/studio-types'
import { computeInvoiceTotals, getClientDefaultTaxRate } from '@owsso/studio-data'
import { appendLedgerEvent, appendVoidReversal, listLedgerEvents } from './ledger-service'
import {
  StudioLockedError,
  StudioNotFoundError,
  StudioValidationError,
  newId,
  nowIso,
} from './utils'

type InvoiceRow = {
  id: string
  client_id: string
  project_id: string | null
  number: string
  status: string
  created_by: string
  currency: string
  subtotal: number
  tax_total: number
  total: number
  tax_rate: number | null
  lines_json: string
  notes: string | null
  rejection_reason: string | null
  correction_of: string | null
  is_demo: number
  approved_at: string | null
  issued_at: string | null
  sent_at: string | null
  created_at: string
  updated_at: string
  client_name?: string
}

function parseLines(json: string): InvoiceLine[] {
  try {
    const parsed = JSON.parse(json) as InvoiceLine[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function mapInvoice(row: InvoiceRow): Invoice {
  return {
    id: row.id,
    client_id: row.client_id,
    project_id: row.project_id,
    number: row.number,
    status: row.status as InvoiceStatus,
    created_by: row.created_by as 'human' | 'agent',
    currency: row.currency as 'USD' | 'EGP',
    tax_rate: row.tax_rate,
    lines: parseLines(row.lines_json),
    subtotal: row.subtotal ?? row.total,
    tax_total: row.tax_total ?? 0,
    total: row.total,
    notes: row.notes,
    rejection_reason: row.rejection_reason,
    correction_of: row.correction_of,
    is_demo: row.is_demo === 1,
    issued_at: row.issued_at,
    sent_at: row.sent_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

function getTaxPreset(db: Database.Database): number | null {
  const row = db.prepare(`SELECT value FROM settings WHERE key = 'tax_preset_standard'`).get() as
    | { value: string }
    | undefined
  if (!row?.value) return null
  const n = Number(row.value)
  return Number.isFinite(n) ? n : null
}

function resolveDefaultTax(db: Database.Database, clientId: string, override: number | null | undefined): number | null {
  const client = db.prepare('SELECT tax_rate FROM clients WHERE id = ?').get(clientId) as
    | { tax_rate: number | null }
    | undefined
  return override ?? getClientDefaultTaxRate(client?.tax_rate ?? null, getTaxPreset(db))
}

function normalizeLines(
  lines: Array<{ id?: string; description: string; quantity: number; unit_price: number; tax_rate?: number | null; currency?: 'USD' | 'EGP' }>,
  currency: 'USD' | 'EGP'
): InvoiceLine[] {
  return lines.map((line) => ({
    id: line.id ?? newId(),
    description: line.description,
    quantity: line.quantity,
    unit_price: line.unit_price,
    tax_rate: line.tax_rate ?? null,
    currency: line.currency ?? currency,
  }))
}

export function allocateInvoiceNumber(db: Database.Database, year: number): string {
  db.prepare(
    `INSERT INTO invoice_sequences(year, last_seq) VALUES(?, 1)
     ON CONFLICT(year) DO UPDATE SET last_seq = last_seq + 1`
  ).run(year)
  const row = db.prepare('SELECT last_seq FROM invoice_sequences WHERE year = ?').get(year) as { last_seq: number }
  return `INV-${year}-${String(row.last_seq).padStart(4, '0')}`
}

export function listInvoices(
  db: Database.Database,
  args: { status?: string; createdBy?: string; clientId?: string; includeDemo?: boolean; limit?: number } = {}
) {
  let sql = `
    SELECT i.*, c.name AS client_name
    FROM invoices i
    INNER JOIN clients c ON c.id = i.client_id
    WHERE 1=1
  `
  const params: unknown[] = []
  if (args.status) {
    sql += ' AND i.status = ?'
    params.push(args.status)
  }
  if (args.createdBy) {
    sql += ' AND i.created_by = ?'
    params.push(args.createdBy)
  }
  if (args.clientId) {
    sql += ' AND i.client_id = ?'
    params.push(args.clientId)
  }
  if (!args.includeDemo) sql += ' AND i.is_demo = 0'
  sql += ' ORDER BY i.updated_at DESC LIMIT ?'
  params.push(Math.min(args.limit ?? 50, 200))
  const rows = db.prepare(sql).all(...params) as InvoiceRow[]
  return rows.map((r) => ({ ...mapInvoice(r), client_name: r.client_name }))
}

export function getInvoice(db: Database.Database, id: string) {
  const row = db
    .prepare(
      `SELECT i.*, c.name AS client_name FROM invoices i
       INNER JOIN clients c ON c.id = i.client_id WHERE i.id = ?`
    )
    .get(id) as InvoiceRow | undefined
  if (!row) throw new StudioNotFoundError('Invoice not found')
  return { ...mapInvoice(row), client_name: row.client_name }
}

export function createInvoice(db: Database.Database, raw: unknown) {
  const parsed = InvoiceCreateSchema.safeParse(raw)
  if (!parsed.success) throw new StudioValidationError(parsed.error.message)

  const client = db.prepare('SELECT id, is_demo FROM clients WHERE id = ?').get(parsed.data.client_id)
  if (!client) throw new StudioNotFoundError('Client not found')

  const currency = parsed.data.currency
  const defaultTax = resolveDefaultTax(db, parsed.data.client_id, parsed.data.tax_rate)
  const lines = normalizeLines(parsed.data.lines, currency)
  const totals = computeInvoiceTotals(lines, defaultTax)
  const now = nowIso()
  const id = newId()
  const isDemo = parsed.data.is_demo ?? (client as { is_demo: number }).is_demo === 1
  const draftNumber = `DRAFT-${id.slice(0, 8).toUpperCase()}`

  db.prepare(
    `INSERT INTO invoices (
      id, client_id, project_id, number, status, created_by, currency,
      subtotal, tax_total, total, tax_rate, lines_json, notes, rejection_reason,
      correction_of, is_demo, approved_at, issued_at, sent_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    parsed.data.client_id,
    parsed.data.project_id ?? null,
    draftNumber,
    'draft',
    parsed.data.created_by ?? 'human',
    currency,
    totals.subtotal,
    totals.tax_total,
    totals.total,
    defaultTax,
    JSON.stringify(lines),
    parsed.data.notes ?? null,
    null,
    null,
    isDemo ? 1 : 0,
    null,
    null,
    null,
    now,
    now
  )

  appendLedgerEvent(db, {
    event_type: 'invoice_created',
    client_id: parsed.data.client_id,
    invoice_id: id,
    project_id: parsed.data.project_id ?? null,
    amount: totals.total,
    currency,
    is_demo: isDemo,
  })

  return getInvoice(db, id)
}

export function updateInvoice(db: Database.Database, raw: unknown) {
  const parsed = InvoiceUpdateSchema.safeParse(raw)
  if (!parsed.success) throw new StudioValidationError(parsed.error.message)

  const existing = db.prepare('SELECT * FROM invoices WHERE id = ?').get(parsed.data.id) as InvoiceRow | undefined
  if (!existing) throw new StudioNotFoundError('Invoice not found')
  if (existing.updated_at !== parsed.data.expected_updated_at) throw new StudioLockedError()
  if (existing.status !== 'draft') {
    throw new StudioValidationError('Only draft invoices can be edited.')
  }

  const currency = (parsed.data.patch.currency ?? existing.currency) as 'USD' | 'EGP'
  const lines = parsed.data.patch.lines
    ? normalizeLines(parsed.data.patch.lines, currency)
    : parseLines(existing.lines_json)
  const defaultTax = resolveDefaultTax(
    db,
    existing.client_id,
    parsed.data.patch.tax_rate !== undefined ? parsed.data.patch.tax_rate : existing.tax_rate
  )
  const totals = computeInvoiceTotals(lines, defaultTax)
  const now = nowIso()

  db.prepare(
    `UPDATE invoices SET
      currency = ?, subtotal = ?, tax_total = ?, total = ?, tax_rate = ?,
      lines_json = ?, notes = COALESCE(?, notes), updated_at = ?
     WHERE id = ?`
  ).run(
    currency,
    totals.subtotal,
    totals.tax_total,
    totals.total,
    defaultTax,
    JSON.stringify(lines),
    parsed.data.patch.notes ?? null,
    now,
    parsed.data.id
  )

  return getInvoice(db, parsed.data.id)
}

export function transitionInvoice(db: Database.Database, raw: unknown) {
  const parsed = InvoiceTransitionSchema.safeParse(raw)
  if (!parsed.success) throw new StudioValidationError(parsed.error.message)

  const existing = db.prepare('SELECT * FROM invoices WHERE id = ?').get(parsed.data.id) as InvoiceRow | undefined
  if (!existing) throw new StudioNotFoundError('Invoice not found')
  if (existing.updated_at !== parsed.data.expected_updated_at) throw new StudioLockedError()

  const from = existing.status as InvoiceStatus
  const to = parsed.data.to
  if (!canTransitionInvoice(from, to)) {
    throw new StudioValidationError(`Cannot transition invoice from ${from} to ${to}.`)
  }
  if (to === 'rejected' && !parsed.data.rejection_reason?.trim()) {
    throw new StudioValidationError('Rejection reason is required.')
  }

  const now = nowIso()
  let number = existing.number
  let approvedAt = existing.approved_at
  let issuedAt = existing.issued_at
  let sentAt = existing.sent_at
  let rejectionReason = existing.rejection_reason

  if (to === 'approved') {
    const year = new Date().getFullYear()
    number = allocateInvoiceNumber(db, year)
    approvedAt = now
    issuedAt = now
    appendLedgerEvent(db, {
      event_type: 'invoice_approved',
      client_id: existing.client_id,
      invoice_id: existing.id,
      project_id: existing.project_id,
      amount: existing.total,
      currency: existing.currency as 'USD' | 'EGP',
      is_demo: existing.is_demo === 1,
    })
  } else if (to === 'sent') {
    sentAt = now
    appendLedgerEvent(db, {
      event_type: 'invoice_sent',
      client_id: existing.client_id,
      invoice_id: existing.id,
      project_id: existing.project_id,
      amount: existing.total,
      currency: existing.currency as 'USD' | 'EGP',
      is_demo: existing.is_demo === 1,
    })
  } else if (to === 'paid') {
    appendLedgerEvent(db, {
      event_type: 'invoice_paid',
      client_id: existing.client_id,
      invoice_id: existing.id,
      project_id: existing.project_id,
      amount: existing.total,
      currency: existing.currency as 'USD' | 'EGP',
      is_demo: existing.is_demo === 1,
    })
  } else if (to === 'rejected') {
    rejectionReason = parsed.data.rejection_reason!.trim()
    appendLedgerEvent(db, {
      event_type: 'invoice_rejected',
      client_id: existing.client_id,
      invoice_id: existing.id,
      project_id: existing.project_id,
      amount: null,
      currency: existing.currency as 'USD' | 'EGP',
      metadata_json: JSON.stringify({ reason: rejectionReason }),
      is_demo: existing.is_demo === 1,
    })
  } else if (to === 'void') {
    const approval = listLedgerEvents(db, {
      invoiceId: existing.id,
      includeDemo: existing.is_demo === 1,
      limit: 20,
    }).find((e) => e.event_type === 'invoice_approved')
    appendLedgerEvent(db, {
      event_type: 'invoice_voided',
      client_id: existing.client_id,
      invoice_id: existing.id,
      project_id: existing.project_id,
      amount: -Math.abs(existing.total),
      currency: existing.currency as 'USD' | 'EGP',
      is_demo: existing.is_demo === 1,
    })
    if (approval) {
      appendVoidReversal(
        db,
        {
          id: existing.id,
          client_id: existing.client_id,
          project_id: existing.project_id,
          total: existing.total,
          currency: existing.currency,
          is_demo: existing.is_demo === 1,
        },
        approval.id
      )
    }
  }

  db.prepare(
    `UPDATE invoices SET status = ?, number = ?, approved_at = ?, issued_at = ?, sent_at = ?,
      rejection_reason = ?, updated_at = ? WHERE id = ?`
  ).run(to, number, approvedAt, issuedAt, sentAt, rejectionReason, now, parsed.data.id)

  return getInvoice(db, parsed.data.id)
}

export type InvoiceWithClient = Invoice & { client_name?: string }
