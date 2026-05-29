import type Database from 'better-sqlite3'

function redactValue(key: string, value: unknown, verbosePii: boolean): unknown {
  if (verbosePii) return value
  const k = key.toLowerCase()
  if (k.includes('name') && typeof value === 'string') return '[redacted]'
  if (k.includes('email') && typeof value === 'string') return '[redacted]'
  if (k.includes('phone') && typeof value === 'string') return '[redacted]'
  if (k === 'trn' || k.includes('trn')) return '[redacted]'
  if (k === 'total' || k === 'subtotal' || k === 'tax_total' || k === 'amount') return '[redacted]'
  if (k === 'tax_rate') return '[redacted]'
  if (k === 'notes' || k === 'rejection_reason') return '[redacted]'
  if (k === 'lines_json') return '[]'
  if (k === 'metadata_json') return null
  return value
}

function redactRow(row: Record<string, unknown>, verbosePii: boolean): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(row)) {
    out[key] = redactValue(key, value, verbosePii)
  }
  return out
}

export function exportStudioSnapshot(db: Database.Database, verbosePii = false) {
  const clients = db.prepare('SELECT * FROM clients ORDER BY created_at').all() as Record<string, unknown>[]
  const projects = db.prepare('SELECT * FROM projects ORDER BY created_at').all() as Record<string, unknown>[]
  const invoices = db.prepare('SELECT * FROM invoices ORDER BY created_at').all() as Record<string, unknown>[]
  const retainers = db.prepare('SELECT * FROM retainers ORDER BY created_at').all() as Record<string, unknown>[]
  const ledger = db
    .prepare('SELECT * FROM ledger_events ORDER BY created_at DESC LIMIT 500')
    .all() as Record<string, unknown>[]
  const settings = db.prepare('SELECT key, value FROM settings ORDER BY key').all() as Array<{
    key: string
    value: string
  }>

  const redactedSettings = settings.map((s) => {
    if (verbosePii) return s
    const sensitive = ['legal_entity', 'trn', 'fx_', 'email', 'phone']
    if (sensitive.some((p) => s.key.includes(p))) return { key: s.key, value: '[redacted]' }
    return s
  })

  return {
    exported_at: new Date().toISOString(),
    verbose_pii: verbosePii,
    schema_version: db.prepare(`SELECT value FROM schema_meta WHERE key = 'schema_version'`).get() as
      | { value: string }
      | undefined,
    clients: clients.map((r) => redactRow(r, verbosePii)),
    projects: projects.map((r) => redactRow(r, verbosePii)),
    invoices: invoices.map((r) => redactRow(r, verbosePii)),
    retainers: retainers.map((r) => redactRow(r, verbosePii)),
    ledger_events: ledger.map((r) => redactRow(r, verbosePii)),
    settings: redactedSettings,
  }
}
