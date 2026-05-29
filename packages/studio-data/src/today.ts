import type Database from 'better-sqlite3'
import type {
  AgentQueueItem,
  FocusTask,
  InvoiceQueueItem,
  TodayPayload,
} from '@owsso/studio-types'
import { loadRetainerBurnSnippets } from './retainer-burn.js'

const ACTIVE_STATUSES = ['active', 'today_pinned'] as const
const MAX_FOCUS = 3
const ACTIVE_PROJECT_WARN = 15

export function isAgentKillSwitchActive(db: Database.Database): boolean {
  const row = db.prepare(`SELECT value FROM settings WHERE key = 'agent_kill_switch'`).get() as
    | { value: string }
    | undefined
  return row?.value === 'true'
}

function countActiveProjects(db: Database.Database, includeDemo: boolean): number {
  let sql = `SELECT COUNT(*) AS c FROM projects WHERE status IN ('active', 'today_pinned')`
  if (!includeDemo) sql += ' AND is_demo = 0'
  return (db.prepare(sql).get() as { c: number }).c
}

function loadFocusTasks(db: Database.Database, includeDemo: boolean): FocusTask[] {
  let sql = `
    SELECT
      ti.project_id,
      ti.task_id,
      ti.milestone_id,
      ti.label,
      ti.status,
      ti.due_date,
      ti.pinned,
      p.name AS project_name,
      p.client_id,
      c.name AS client_name
    FROM task_index ti
    INNER JOIN projects p ON p.id = ti.project_id
    LEFT JOIN clients c ON c.id = p.client_id
    WHERE p.status IN ('active', 'today_pinned')
      AND ti.status NOT IN ('done')
  `
  if (!includeDemo) sql += ' AND p.is_demo = 0 AND ti.project_id IN (SELECT id FROM projects WHERE is_demo = 0)'
  sql += `
    ORDER BY
      CASE WHEN ti.due_date IS NULL THEN 1 ELSE 0 END,
      ti.due_date ASC,
      ti.pinned DESC,
      ti.updated_at DESC
    LIMIT ${MAX_FOCUS}
  `
  const rows = db.prepare(sql).all() as Array<{
    project_id: string
    task_id: string
    milestone_id: string
    label: string
    status: string
    due_date: string | null
    pinned: number
    project_name: string
    client_id: string | null
    client_name: string | null
  }>
  return rows.map((r) => ({
    project_id: r.project_id,
    project_name: r.project_name,
    client_id: r.client_id,
    client_name: r.client_name,
    task_id: r.task_id,
    milestone_id: r.milestone_id,
    label: r.label,
    status: r.status,
    due_date: r.due_date,
    pinned: r.pinned === 1,
  }))
}

function loadAgentQueue(db: Database.Database, includeDemo: boolean): AgentQueueItem[] {
  let sql = `
    SELECT ti.project_id, ti.task_id, ti.label, ti.status, p.name AS project_name
    FROM task_index ti
    INNER JOIN projects p ON p.id = ti.project_id
    WHERE p.status IN ('active', 'today_pinned')
      AND ti.status IN ('blocked', 'in_progress', 'review')
  `
  if (!includeDemo) sql += ' AND p.is_demo = 0'
  sql += ` ORDER BY CASE ti.status WHEN 'blocked' THEN 0 WHEN 'in_progress' THEN 1 ELSE 2 END, ti.updated_at DESC LIMIT 20`

  const rows = db.prepare(sql).all() as Array<{
    project_id: string
    task_id: string
    label: string
    status: string
    project_name: string
  }>

  return rows.map((r) => ({
    project_id: r.project_id,
    project_name: r.project_name,
    task_id: r.task_id,
    label: r.label,
    status: r.status,
    queue_reason: r.status === 'blocked' ? ('blocked' as const) : ('waiting' as const),
  }))
}

function loadInvoiceQueue(
  db: Database.Database,
  status: 'approved' | 'draft',
  createdBy: 'human' | 'agent' | null,
  includeDemo: boolean
): InvoiceQueueItem[] {
  let sql = `
    SELECT i.id, i.number, i.client_id, i.total, i.currency, i.status, i.created_by, c.name AS client_name
    FROM invoices i
    INNER JOIN clients c ON c.id = i.client_id
    WHERE i.status = ?
      AND i.sent_at IS NULL
  `
  const params: unknown[] = [status]
  if (createdBy) {
    sql += ' AND i.created_by = ?'
    params.push(createdBy)
  }
  if (!includeDemo) sql += ' AND i.is_demo = 0'
  sql += ' ORDER BY i.updated_at DESC LIMIT 20'

  const rows = db.prepare(sql).all(...params) as Array<{
    id: string
    number: string
    client_id: string
    client_name: string
    total: number
    currency: string
    status: string
    created_by: string
  }>

  return rows.map((r) => ({
    id: r.id,
    number: r.number,
    client_id: r.client_id,
    client_name: r.client_name,
    total: r.total,
    currency: r.currency,
    status: r.status,
    created_by: r.created_by,
  }))
}

export function buildTodayPayload(
  db: Database.Database,
  options: { includeDemo?: boolean } = {}
): TodayPayload {
  const includeDemo = options.includeDemo ?? true
  const activeProjectCount = countActiveProjects(db, includeDemo)

  return {
    focusTasks: loadFocusTasks(db, includeDemo),
    agentQueue: loadAgentQueue(db, includeDemo),
    retainerAlerts: loadRetainerBurnSnippets(db, includeDemo),
    needsSend: loadInvoiceQueue(db, 'approved', null, includeDemo),
    draftsToReview: loadInvoiceQueue(db, 'draft', 'agent', includeDemo),
    activeProjectCount,
    activeProjectWarn: activeProjectCount > ACTIVE_PROJECT_WARN,
    agentKillSwitchActive: isAgentKillSwitchActive(db),
    generatedAt: new Date().toISOString(),
  }
}

export { ACTIVE_PROJECT_WARN, ACTIVE_STATUSES }
