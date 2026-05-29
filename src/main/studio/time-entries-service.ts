import type Database from 'better-sqlite3'
import { TimeEntryCreateSchema } from '@owsso/studio-types'
import {
  StudioNotFoundError,
  StudioProjectReadonlyError,
  StudioTimerAlreadyRunningError,
  StudioTimerNotActiveError,
  StudioValidationError,
  newId,
  nowIso,
} from './utils'

const ACTIVE_TIMER_KEY = 'active_timer'
const WRITABLE_STATUSES = new Set(['active', 'today_pinned', 'lead', 'in_progress'])

export interface TimeEntryDto {
  id: string
  project_id: string
  task_id: string | null
  client_id: string | null
  started_at: string
  ended_at: string | null
  duration_minutes: number | null
  billable: boolean
  source: string
  notes: string | null
  is_demo: boolean
  created_at: string
}

export interface ActiveTimerDto {
  project_id: string
  task_id: string | null
  client_id: string | null
  started_at: string
  billable: boolean
  is_demo: boolean
}

function mapRow(row: {
  id: string
  project_id: string
  task_id: string | null
  client_id: string | null
  started_at: string
  ended_at: string | null
  duration_minutes: number | null
  billable: number
  source: string
  notes: string | null
  is_demo: number
  created_at: string
}): TimeEntryDto {
  return {
    ...row,
    billable: row.billable === 1,
    is_demo: row.is_demo === 1,
  }
}

function assertProjectWritable(db: Database.Database, projectId: string): {
  id: string
  client_id: string | null
  status: string
  is_demo: number
} {
  const project = db.prepare('SELECT id, client_id, status, is_demo FROM projects WHERE id = ?').get(projectId) as
    | { id: string; client_id: string | null; status: string; is_demo: number }
    | undefined
  if (!project) throw new StudioNotFoundError('Project not found')
  if (!WRITABLE_STATUSES.has(project.status)) {
    throw new StudioProjectReadonlyError('Time tracking is disabled for archived or done projects.')
  }
  return project
}

function readActiveTimer(db: Database.Database): ActiveTimerDto | null {
  const row = db.prepare(`SELECT value FROM settings WHERE key = ?`).get(ACTIVE_TIMER_KEY) as
    | { value: string }
    | undefined
  if (!row?.value) return null
  try {
    return JSON.parse(row.value) as ActiveTimerDto
  } catch {
    return null
  }
}

function writeActiveTimer(db: Database.Database, timer: ActiveTimerDto | null): void {
  if (!timer) {
    db.prepare(`DELETE FROM settings WHERE key = ?`).run(ACTIVE_TIMER_KEY)
    return
  }
  db.prepare(
    `INSERT INTO settings(key, value) VALUES(?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  ).run(ACTIVE_TIMER_KEY, JSON.stringify(timer))
}

export function getActiveTimer(db: Database.Database): ActiveTimerDto | null {
  return readActiveTimer(db)
}

export function startTimer(
  db: Database.Database,
  args: { projectId: string; taskId?: string | null; billable?: boolean }
): ActiveTimerDto {
  if (readActiveTimer(db)) throw new StudioTimerAlreadyRunningError()
  const project = assertProjectWritable(db, args.projectId)
  const now = nowIso()
  const timer: ActiveTimerDto = {
    project_id: project.id,
    task_id: args.taskId ?? null,
    client_id: project.client_id,
    started_at: now,
    billable: args.billable ?? true,
    is_demo: project.is_demo === 1,
  }
  writeActiveTimer(db, timer)
  return timer
}

export function stopTimer(db: Database.Database): TimeEntryDto {
  const active = readActiveTimer(db)
  if (!active) throw new StudioTimerNotActiveError()
  assertProjectWritable(db, active.project_id)

  const ended = nowIso()
  const durationMinutes = Math.max(
    1,
    Math.round((new Date(ended).getTime() - new Date(active.started_at).getTime()) / 60000)
  )
  const id = newId()
  const created = nowIso()

  db.prepare(
    `INSERT INTO time_entries (
      id, project_id, task_id, client_id, started_at, ended_at, duration_minutes,
      billable, source, notes, is_demo, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'timer', NULL, ?, ?)`
  ).run(
    id,
    active.project_id,
    active.task_id,
    active.client_id,
    active.started_at,
    ended,
    durationMinutes,
    active.billable ? 1 : 0,
    active.is_demo ? 1 : 0,
    created
  )

  writeActiveTimer(db, null)

  const row = db.prepare('SELECT * FROM time_entries WHERE id = ?').get(id) as Parameters<typeof mapRow>[0]
  return mapRow(row)
}

export function listTimeEntries(
  db: Database.Database,
  args: { projectId?: string; taskId?: string; includeDemo?: boolean; limit?: number } = {}
): TimeEntryDto[] {
  let sql = 'SELECT * FROM time_entries WHERE 1=1'
  const params: unknown[] = []
  if (args.projectId) {
    sql += ' AND project_id = ?'
    params.push(args.projectId)
  }
  if (args.taskId) {
    sql += ' AND task_id = ?'
    params.push(args.taskId)
  }
  if (!args.includeDemo) sql += ' AND is_demo = 0'
  sql += ' ORDER BY started_at DESC LIMIT ?'
  params.push(Math.min(args.limit ?? 50, 200))
  const rows = db.prepare(sql).all(...params) as Array<Parameters<typeof mapRow>[0]>
  return rows.map(mapRow)
}

export function createTimeEntry(db: Database.Database, raw: unknown): TimeEntryDto {
  const parsed = TimeEntryCreateSchema.safeParse(raw)
  if (!parsed.success) throw new StudioValidationError(parsed.error.message)

  const project = assertProjectWritable(db, parsed.data.project_id)
  const id = newId()
  const created = nowIso()
  const ended = parsed.data.ended_at ?? created
  const duration =
    parsed.data.duration_minutes ??
    Math.max(1, Math.round((new Date(ended).getTime() - new Date(parsed.data.started_at).getTime()) / 60000))

  const isDemo = parsed.data.is_demo ?? project.is_demo === 1

  db.prepare(
    `INSERT INTO time_entries (
      id, project_id, task_id, client_id, started_at, ended_at, duration_minutes,
      billable, source, notes, is_demo, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    parsed.data.project_id,
    parsed.data.task_id ?? null,
    parsed.data.client_id ?? project.client_id,
    parsed.data.started_at,
    ended,
    duration,
    parsed.data.billable ? 1 : 0,
    parsed.data.source ?? 'manual',
    parsed.data.notes ?? null,
    isDemo ? 1 : 0,
    created
  )

  const row = db.prepare('SELECT * FROM time_entries WHERE id = ?').get(id) as Parameters<typeof mapRow>[0]
  return mapRow(row)
}

export function logAgentEstimatedTime(
  db: Database.Database,
  args: {
    projectId: string
    taskId: string
    durationMinutes: number
    notes?: string
  }
): TimeEntryDto {
  const project = assertProjectWritable(db, args.projectId)
  const ended = nowIso()
  const started = new Date(new Date(ended).getTime() - args.durationMinutes * 60000).toISOString()

  return createTimeEntry(db, {
    project_id: args.projectId,
    task_id: args.taskId,
    client_id: project.client_id,
    started_at: started,
    ended_at: ended,
    duration_minutes: args.durationMinutes,
    billable: true,
    source: 'agent_estimate',
    notes: args.notes ?? 'Auto-estimated on MCP complete_task',
    is_demo: project.is_demo === 1,
  })
}
