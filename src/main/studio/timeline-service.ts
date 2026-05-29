import type Database from 'better-sqlite3'
import { TimelineEventTypeSchema } from '@owsso/studio-types'
import type { StudioClientRow } from './mappers'

export interface TimelineEventDto {
  id: string
  client_id: string
  event_type: string
  title: string
  body: string | null
  occurred_at: string
  meta_json: string | null
  is_demo: boolean
  created_at: string
}

function mapTimelineRow(row: {
  id: string
  client_id: string
  event_type: string
  title: string
  body: string | null
  occurred_at: string
  meta_json: string | null
  is_demo: number
  created_at: string
}): TimelineEventDto {
  return {
    ...row,
    is_demo: row.is_demo === 1,
  }
}

export function listClientTimeline(
  db: Database.Database,
  args: {
    clientId: string
    types?: string[]
    includeDemo?: boolean
    month?: string
    limit?: number
    offset?: number
  }
) {
  const client = db.prepare('SELECT * FROM clients WHERE id = ?').get(args.clientId) as
    | StudioClientRow
    | undefined
  if (!client) return null

  let sql = 'SELECT * FROM client_timeline_events WHERE client_id = ?'
  const params: unknown[] = [args.clientId]

  if (!args.includeDemo) {
    sql += ' AND is_demo = 0'
  }
  if (args.types?.length) {
    const parsedTypes = args.types.map((t) => TimelineEventTypeSchema.parse(t))
    sql += ` AND event_type IN (${parsedTypes.map(() => '?').join(',')})`
    params.push(...parsedTypes)
  }
  if (args.month) {
    sql += ` AND occurred_at >= ? AND occurred_at < ?`
    const [year, month] = args.month.split('-').map(Number)
    const start = new Date(Date.UTC(year, month - 1, 1)).toISOString()
    const end = new Date(Date.UTC(year, month, 1)).toISOString()
    params.push(start, end)
  }

  sql += ' ORDER BY occurred_at DESC'
  if (args.limit) {
    sql += ' LIMIT ?'
    params.push(args.limit)
    if (args.offset) {
      sql += ' OFFSET ?'
      params.push(args.offset)
    }
  }

  const rows = db.prepare(sql).all(...params) as Array<Parameters<typeof mapTimelineRow>[0]>
  return rows.map(mapTimelineRow)
}

export function listTimelineMonths(
  db: Database.Database,
  clientId: string,
  includeDemo = true
): string[] {
  let sql = `
    SELECT DISTINCT substr(occurred_at, 1, 7) AS month_key
    FROM client_timeline_events
    WHERE client_id = ?
  `
  const params: unknown[] = [clientId]
  if (!includeDemo) {
    sql += ' AND is_demo = 0'
  }
  sql += ' ORDER BY month_key DESC'
  const rows = db.prepare(sql).all(...params) as Array<{ month_key: string }>
  return rows.map((r) => r.month_key)
}
