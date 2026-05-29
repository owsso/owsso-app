import type Database from 'better-sqlite3'
import {
  parseUtcDate,
  resolveCurrentPeriod,
  periodElapsedPercent,
  isPeriodClosed,
  computeHoursBurnPercent,
  shouldWarn80,
  formatExhaustLabel,
} from './retainer-math.js'
import type { RetainerBurnSnippet } from '@owsso/studio-types'

export interface RetainerRow {
  id: string
  client_id: string
  client_name: string
  name: string
  hours_cap: number | null
  amount_cap: number | null
  currency: string
  period_start: string | null
  period_end: string | null
}

export function sumBillableHoursForRetainer(
  db: Database.Database,
  retainer: { client_id: string; project_id?: string | null; period_start: string; period_end: string },
  includeDemo: boolean
): number {
  let sql = `
    SELECT COALESCE(SUM(duration_minutes), 0) AS mins
    FROM time_entries
    WHERE client_id = ?
      AND billable = 1
      AND ended_at IS NOT NULL
      AND started_at >= ?
      AND started_at < ?
  `
  const params: unknown[] = [retainer.client_id, retainer.period_start, retainer.period_end]
  if (!includeDemo) sql += ' AND is_demo = 0'
  if (retainer.project_id) {
    sql += ' AND project_id = ?'
    params.push(retainer.project_id)
  }
  const row = db.prepare(sql).get(...params) as { mins: number }
  return row.mins / 60
}

export function buildRetainerBurnSnippet(
  db: Database.Database,
  row: RetainerRow,
  includeDemo: boolean,
  now: Date = new Date()
): RetainerBurnSnippet {
  let periodStartIso = row.period_start
  let periodEndIso = row.period_end
  let elapsedPercent = 35
  let periodClosed = false
  let exhaustLabel: string | null = null

  if (row.period_start) {
    const anchor = parseUtcDate(row.period_start)
    const window = resolveCurrentPeriod(anchor, now)
    periodStartIso = window.periodStart.toISOString()
    periodEndIso = window.periodEnd.toISOString()
    elapsedPercent = periodElapsedPercent(window.periodStart, window.periodEnd, now)
    periodClosed = isPeriodClosed(window.periodEnd, now)
    exhaustLabel = formatExhaustLabel(window.periodEnd)
  } else if (row.period_end) {
    const end = parseUtcDate(row.period_end)
    elapsedPercent = row.period_start
      ? periodElapsedPercent(parseUtcDate(row.period_start), end, now)
      : 35
    periodClosed = isPeriodClosed(end, now)
    exhaustLabel = formatExhaustLabel(end)
  }

  const hoursUsed =
    periodStartIso && periodEndIso
      ? sumBillableHoursForRetainer(
          db,
          {
            client_id: row.client_id,
            period_start: periodStartIso,
            period_end: periodEndIso,
          },
          includeDemo
        )
      : 0

  const hoursBurnPercent = computeHoursBurnPercent(hoursUsed, row.hours_cap)
  const burnPercent = hoursBurnPercent ?? elapsedPercent
  const warn80 = shouldWarn80(hoursBurnPercent, elapsedPercent, row.hours_cap)

  return {
    retainer_id: row.id,
    client_id: row.client_id,
    client_name: row.client_name,
    name: row.name,
    burn_percent: burnPercent,
    elapsed_percent: elapsedPercent,
    hours_burn_percent: hoursBurnPercent,
    hours_used: row.hours_cap != null ? Math.round(hoursUsed * 10) / 10 : null,
    exhaust_label: exhaustLabel,
    hours_cap: row.hours_cap,
    amount_cap: row.amount_cap,
    currency: row.currency,
    warn_80: warn80,
    period_closed: periodClosed,
  }
}

export function loadRetainerBurnSnippets(
  db: Database.Database,
  includeDemo: boolean
): RetainerBurnSnippet[] {
  let sql = `
    SELECT r.*, c.name AS client_name
    FROM retainers r
    INNER JOIN clients c ON c.id = r.client_id
    WHERE r.status = 'active'
  `
  if (!includeDemo) sql += ' AND r.is_demo = 0'
  sql += ` ORDER BY CASE WHEN r.period_end IS NULL THEN 1 ELSE 0 END, r.period_end ASC LIMIT 12`

  const rows = db.prepare(sql).all() as RetainerRow[]
  return rows.map((r) => buildRetainerBurnSnippet(db, r, includeDemo))
}

export function getRetainerBurnById(
  db: Database.Database,
  retainerId: string,
  includeDemo: boolean
): RetainerBurnSnippet | null {
  const row = db
    .prepare(
      `SELECT r.*, c.name AS client_name
       FROM retainers r
       INNER JOIN clients c ON c.id = r.client_id
       WHERE r.id = ?`
    )
    .get(retainerId) as RetainerRow | undefined
  if (!row) return null
  if (!includeDemo && (row as { is_demo?: number }).is_demo === 1) return null
  return buildRetainerBurnSnippet(db, row, includeDemo)
}
