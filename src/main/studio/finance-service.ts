import type Database from 'better-sqlite3'
import { getFxStaleness } from '@owsso/studio-data'
import { appendLedgerEvent } from './ledger-service'
import { StudioValidationError, nowIso } from './utils'

export interface FinanceSettings {
  legal_entity_name: string | null
  legal_entity_trn: string | null
  tax_preset_standard: string | null
  tax_preset_exempt: string | null
  fx_usd_egp: string | null
  fx_usd_egp_updated_at: string | null
}

export interface FinanceSummary {
  ledgerTotalsByCurrency: Record<string, number>
  invoiceTotalsByCurrency: Record<string, number>
  fx: FinanceSettings & {
    staleness: ReturnType<typeof getFxStaleness>
    rate: number | null
  }
}

const FINANCE_KEYS = [
  'legal_entity_name',
  'legal_entity_trn',
  'tax_preset_standard',
  'tax_preset_exempt',
  'fx_usd_egp',
  'fx_usd_egp_updated_at',
] as const

export function getFinanceSettings(db: Database.Database): FinanceSettings {
  const rows = db
    .prepare(`SELECT key, value FROM settings WHERE key IN (${FINANCE_KEYS.map(() => '?').join(', ')})`)
    .all(...FINANCE_KEYS) as Array<{ key: string; value: string }>
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]))
  return {
    legal_entity_name: map.legal_entity_name ?? null,
    legal_entity_trn: map.legal_entity_trn ?? null,
    tax_preset_standard: map.tax_preset_standard ?? null,
    tax_preset_exempt: map.tax_preset_exempt ?? null,
    fx_usd_egp: map.fx_usd_egp ?? null,
    fx_usd_egp_updated_at: map.fx_usd_egp_updated_at ?? null,
  }
}

export function getFinanceSummary(db: Database.Database, includeDemo: boolean): FinanceSummary {
  const settings = getFinanceSettings(db)
  const rate = settings.fx_usd_egp ? Number(settings.fx_usd_egp) : null
  const staleness = getFxStaleness(settings.fx_usd_egp_updated_at)

  let ledgerSql = `SELECT currency, COALESCE(SUM(amount), 0) AS total FROM ledger_events WHERE amount IS NOT NULL`
  if (!includeDemo) ledgerSql += ' AND is_demo = 0'
  ledgerSql += ' GROUP BY currency'

  let invoiceSql = `
    SELECT currency, COALESCE(SUM(total), 0) AS total FROM invoices
    WHERE status IN ('approved', 'sent')
  `
  if (!includeDemo) invoiceSql += ' AND is_demo = 0'
  invoiceSql += ' GROUP BY currency'

  const ledgerRows = db.prepare(ledgerSql).all() as Array<{ currency: string; total: number }>
  const invoiceRows = db.prepare(invoiceSql).all() as Array<{ currency: string; total: number }>

  return {
    ledgerTotalsByCurrency: Object.fromEntries(ledgerRows.map((r) => [r.currency, r.total])),
    invoiceTotalsByCurrency: Object.fromEntries(invoiceRows.map((r) => [r.currency, r.total])),
    fx: {
      ...settings,
      staleness,
      rate: rate != null && Number.isFinite(rate) ? rate : null,
    },
  }
}

export function updateFxRate(db: Database.Database, rate: number): FinanceSettings {
  if (!Number.isFinite(rate) || rate <= 0) {
    throw new StudioValidationError('FX rate must be a positive number.')
  }
  const now = nowIso()
  const upsert = db.prepare(
    `INSERT INTO settings(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  )
  upsert.run('fx_usd_egp', String(rate))
  upsert.run('fx_usd_egp_updated_at', now)

  appendLedgerEvent(db, {
    event_type: 'fx_rate_updated',
    amount: rate,
    currency: 'USD',
    metadata_json: JSON.stringify({ pair: 'USD/EGP', rate }),
    is_demo: false,
  })

  return getFinanceSettings(db)
}
