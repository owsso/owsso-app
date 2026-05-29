import type Database from 'better-sqlite3'
import { InvoiceCreateSchema } from '@owsso/studio-types'
import { computeInvoiceTotals, getClientDefaultTaxRate, isAgentKillSwitchActive } from '@owsso/studio-data'
import { randomUUID } from 'node:crypto'

function nowIso(): string {
  return new Date().toISOString()
}

function newId(): string {
  return randomUUID()
}

export function createInvoiceDraftInDb(db: Database.Database, raw: unknown, projectId: string) {
  if (isAgentKillSwitchActive(db)) {
    throw new Error('STUDIO_AGENT_KILL_SWITCH')
  }

  const parsed = InvoiceCreateSchema.safeParse({ ...(raw as object), created_by: 'agent' })
  if (!parsed.success) throw new Error(`STUDIO_VALIDATION: ${parsed.error.message}`)

  const project = db.prepare('SELECT client_id, is_demo FROM projects WHERE id = ?').get(projectId) as
    | { client_id: string | null; is_demo: number }
    | undefined
  if (!project?.client_id) throw new Error('STUDIO_PROJECT_NO_CLIENT')

  const clientId = parsed.data.client_id ?? project.client_id
  const client = db.prepare('SELECT id, tax_rate, is_demo FROM clients WHERE id = ?').get(clientId) as
    | { id: string; tax_rate: number | null; is_demo: number }
    | undefined
  if (!client) throw new Error('STUDIO_NOT_FOUND')

  const presetRow = db.prepare(`SELECT value FROM settings WHERE key = 'tax_preset_standard'`).get() as
    | { value: string }
    | undefined
  const preset = presetRow?.value ? Number(presetRow.value) : null
  const defaultTax = getClientDefaultTaxRate(client.tax_rate, preset)
  const currency = parsed.data.currency
  const lines = parsed.data.lines.map((line) => ({
    id: line.id ?? newId(),
    description: line.description,
    quantity: line.quantity,
    unit_price: line.unit_price,
    tax_rate: line.tax_rate ?? null,
    currency: line.currency ?? currency,
  }))
  const totals = computeInvoiceTotals(lines, defaultTax)
  const now = nowIso()
  const id = newId()
  const isDemo = parsed.data.is_demo ?? (client.is_demo === 1 || project.is_demo === 1)
  const draftNumber = `DRAFT-${id.slice(0, 8).toUpperCase()}`

  db.prepare(
    `INSERT INTO invoices (
      id, client_id, project_id, number, status, created_by, currency,
      subtotal, tax_total, total, tax_rate, lines_json, notes, rejection_reason,
      correction_of, is_demo, approved_at, issued_at, sent_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, 'draft', 'agent', ?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, NULL, NULL, NULL, ?, ?)`
  ).run(
    id,
    clientId,
    parsed.data.project_id ?? projectId,
    draftNumber,
    currency,
    totals.subtotal,
    totals.tax_total,
    totals.total,
    defaultTax,
    JSON.stringify(lines),
    parsed.data.notes ?? null,
    isDemo ? 1 : 0,
    now,
    now
  )

  db.prepare(
    `INSERT INTO ledger_events (
      id, event_type, client_id, invoice_id, project_id, amount, currency,
      metadata_json, correction_of, is_demo, created_at
    ) VALUES (?, 'invoice_created', ?, ?, ?, ?, ?, NULL, NULL, ?, ?)`
  ).run(newId(), clientId, id, parsed.data.project_id ?? projectId, totals.total, currency, isDemo ? 1 : 0, now)

  return db.prepare('SELECT * FROM invoices WHERE id = ?').get(id)
}
