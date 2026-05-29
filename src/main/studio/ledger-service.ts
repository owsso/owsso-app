import type Database from 'better-sqlite3'
import type { LedgerEvent, LedgerEventType } from '@owsso/studio-types'
import { StudioLedgerImmutableError, StudioNotFoundError, newId, nowIso } from './utils'

export interface LedgerRow {
  id: string
  event_type: string
  client_id: string | null
  invoice_id: string | null
  project_id: string | null
  amount: number | null
  currency: string | null
  metadata_json: string | null
  correction_of: string | null
  is_demo: number
  created_at: string
}

function mapRow(row: LedgerRow): LedgerEvent {
  return {
    id: row.id,
    event_type: row.event_type as LedgerEventType,
    client_id: row.client_id,
    invoice_id: row.invoice_id,
    project_id: row.project_id,
    amount: row.amount,
    currency: (row.currency as 'USD' | 'EGP' | null) ?? null,
    metadata_json: row.metadata_json,
    is_demo: row.is_demo === 1,
    created_at: row.created_at,
  }
}

export function appendLedgerEvent(
  db: Database.Database,
  event: {
    event_type: LedgerEventType
    client_id?: string | null
    invoice_id?: string | null
    project_id?: string | null
    amount?: number | null
    currency?: 'USD' | 'EGP' | null
    metadata_json?: string | null
    correction_of?: string | null
    is_demo?: boolean
  }
): LedgerEvent {
  const id = newId()
  const created = nowIso()
  db.prepare(
    `INSERT INTO ledger_events (
      id, event_type, client_id, invoice_id, project_id, amount, currency,
      metadata_json, correction_of, is_demo, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    event.event_type,
    event.client_id ?? null,
    event.invoice_id ?? null,
    event.project_id ?? null,
    event.amount ?? null,
    event.currency ?? null,
    event.metadata_json ?? null,
    event.correction_of ?? null,
    event.is_demo ? 1 : 0,
    created
  )
  const row = db.prepare('SELECT * FROM ledger_events WHERE id = ?').get(id) as LedgerRow
  return mapRow(row)
}

export function listLedgerEvents(
  db: Database.Database,
  args: { clientId?: string; invoiceId?: string; includeDemo?: boolean; limit?: number } = {}
): LedgerEvent[] {
  let sql = 'SELECT * FROM ledger_events WHERE 1=1'
  const params: unknown[] = []
  if (args.clientId) {
    sql += ' AND client_id = ?'
    params.push(args.clientId)
  }
  if (args.invoiceId) {
    sql += ' AND invoice_id = ?'
    params.push(args.invoiceId)
  }
  if (!args.includeDemo) sql += ' AND is_demo = 0'
  sql += ' ORDER BY created_at DESC LIMIT ?'
  params.push(Math.min(args.limit ?? 100, 500))
  const rows = db.prepare(sql).all(...params) as LedgerRow[]
  return rows.map(mapRow)
}

export function assertLedgerImmutable(db: Database.Database, eventId: string, mutate: 'update' | 'delete'): void {
  const row = db.prepare('SELECT id FROM ledger_events WHERE id = ?').get(eventId)
  if (!row) throw new StudioNotFoundError('Ledger event not found')
  throw new StudioLedgerImmutableError(
    mutate === 'delete'
      ? 'Ledger events cannot be deleted — post a compensating correction row.'
      : 'Ledger events are append-only — post a compensating correction row.'
  )
}

export function appendVoidReversal(
  db: Database.Database,
  invoice: {
    id: string
    client_id: string
    project_id: string | null
    total: number
    currency: string
    is_demo: boolean
  },
  originalLedgerId: string | null
): LedgerEvent {
  return appendLedgerEvent(db, {
    event_type: 'correction',
    client_id: invoice.client_id,
    invoice_id: invoice.id,
    project_id: invoice.project_id,
    amount: -Math.abs(invoice.total),
    currency: invoice.currency as 'USD' | 'EGP',
    metadata_json: JSON.stringify({ reason: 'invoice_voided' }),
    correction_of: originalLedgerId,
    is_demo: invoice.is_demo,
  })
}

export function sumLedgerForClient(
  db: Database.Database,
  clientId: string,
  includeDemo: boolean
): number {
  let sql = `SELECT COALESCE(SUM(amount), 0) AS total FROM ledger_events WHERE client_id = ?`
  if (!includeDemo) sql += ' AND is_demo = 0'
  return (db.prepare(sql).get(clientId) as { total: number }).total
}
