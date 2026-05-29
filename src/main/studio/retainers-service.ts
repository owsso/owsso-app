import type Database from 'better-sqlite3'
import { RetainerCreateSchema } from '@owsso/studio-types'
import { StudioNotFoundError, StudioValidationError, newId, nowIso } from './utils'

export interface RetainerDto {
  id: string
  client_id: string
  project_id: string | null
  name: string
  hours_cap: number | null
  amount_cap: number | null
  currency: string
  period_start: string | null
  period_end: string | null
  status: string
  is_demo: boolean
  created_at: string
  updated_at: string
}

function mapRetainerRow(row: {
  id: string
  client_id: string
  project_id: string | null
  name: string
  hours_cap: number | null
  amount_cap: number | null
  currency: string
  period_start: string | null
  period_end: string | null
  status: string
  is_demo: number
  created_at: string
  updated_at: string
}): RetainerDto {
  return { ...row, is_demo: row.is_demo === 1 }
}

export function listRetainers(
  db: Database.Database,
  args: { clientId?: string; includeDemo?: boolean } = {}
) {
  let sql = 'SELECT * FROM retainers WHERE 1=1'
  const params: unknown[] = []
  if (args.clientId) {
    sql += ' AND client_id = ?'
    params.push(args.clientId)
  }
  if (!args.includeDemo) {
    sql += ' AND is_demo = 0'
  }
  sql += ' ORDER BY updated_at DESC'
  const rows = db.prepare(sql).all(...params) as Array<Parameters<typeof mapRetainerRow>[0]>
  return rows.map(mapRetainerRow)
}

export function createRetainer(db: Database.Database, raw: unknown) {
  const parsed = RetainerCreateSchema.safeParse(raw)
  if (!parsed.success) throw new StudioValidationError(parsed.error.message)

  const client = db.prepare('SELECT id FROM clients WHERE id = ?').get(parsed.data.client_id)
  if (!client) throw new StudioNotFoundError('Client not found')

  const now = nowIso()
  const id = newId()
  db.prepare(
    `INSERT INTO retainers (
      id, client_id, project_id, name, hours_cap, amount_cap, currency,
      period_start, period_end, status, is_demo, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    parsed.data.client_id,
    parsed.data.project_id ?? null,
    parsed.data.name,
    parsed.data.hours_cap ?? null,
    parsed.data.amount_cap ?? null,
    parsed.data.currency ?? 'USD',
    parsed.data.period_start ?? null,
    parsed.data.period_end ?? null,
    parsed.data.status ?? 'active',
    parsed.data.is_demo ? 1 : 0,
    now,
    now
  )

  db.prepare(
    `INSERT INTO client_timeline_events (
      id, client_id, event_type, title, body, occurred_at, meta_json, is_demo, created_at
    ) VALUES (?, ?, 'retainer', ?, NULL, ?, NULL, ?, ?)`
  ).run(
    newId(),
    parsed.data.client_id,
    `Retainer added: ${parsed.data.name}`,
    now,
    parsed.data.is_demo ? 1 : 0,
    now
  )

  const row = db.prepare('SELECT * FROM retainers WHERE id = ?').get(id) as Parameters<
    typeof mapRetainerRow
  >[0]
  return mapRetainerRow(row)
}

export function seedDemoRetainersAndTimeline(db: Database.Database, now: string): void {
  const count = (db.prepare('SELECT COUNT(*) AS c FROM retainers WHERE is_demo = 1').get() as { c: number }).c
  if (count > 0) return

  const demoClients = db
    .prepare('SELECT id, name FROM clients WHERE is_demo = 1 LIMIT 5')
    .all() as Array<{ id: string; name: string }>

  const insertRetainer = db.prepare(
    `INSERT INTO retainers (
      id, client_id, project_id, name, hours_cap, amount_cap, currency,
      period_start, period_end, status, is_demo, created_at, updated_at
    ) VALUES (?, ?, NULL, ?, ?, ?, 'USD', ?, ?, 'active', 1, ?, ?)`
  )

  for (const client of demoClients) {
    const retainerId = newId()
    const periodStart = new Date(Date.now() - 15 * 86400000).toISOString()
    const periodEnd = new Date(Date.now() + 15 * 86400000).toISOString()
    insertRetainer.run(retainerId, client.id, `${client.name} Monthly`, 40, 5000, periodStart, periodEnd, now, now)
  }

  const projects = db
    .prepare('SELECT id, client_id, name, created_at FROM projects WHERE is_demo = 1 AND client_id IS NOT NULL')
    .all() as Array<{ id: string; client_id: string; name: string; created_at: string }>

  const timelineCount = (db.prepare('SELECT COUNT(*) AS c FROM client_timeline_events WHERE is_demo = 1').get() as { c: number }).c
  if (timelineCount === 0) {
    const insertEvent = db.prepare(
      `INSERT INTO client_timeline_events (
        id, client_id, event_type, title, body, occurred_at, meta_json, is_demo, created_at
      ) VALUES (?, ?, ?, ?, NULL, ?, ?, 1, ?)`
    )
    for (const project of projects) {
      insertEvent.run(
        newId(),
        project.client_id,
        'project',
        `Project linked: ${project.name}`,
        project.created_at,
        JSON.stringify({ project_id: project.id }),
        project.created_at
      )
    }
  }
}
