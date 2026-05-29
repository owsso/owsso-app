import type Database from 'better-sqlite3'
import type { SearchResult } from '@owsso/studio-types'
import { StudioValidationError } from './errors.js'
import { getRetainerBurnById } from './retainer-burn.js'

export function searchStudio(
  db: Database.Database,
  args: { q: string; limit?: number; includeDemo?: boolean }
): SearchResult[] {
  const q = args.q.trim()
  if (!q) throw new StudioValidationError('Search query is required.')
  if (q.length < 2) throw new StudioValidationError('Search query must be at least 2 characters.')

  const limit = Math.min(args.limit ?? 20, 50)
  const includeDemo = args.includeDemo ?? true
  const demoFilter = includeDemo ? '' : ' AND is_demo = 0'
  const pattern = `%${q.replace(/[%_]/g, '')}%`

  const results: SearchResult[] = []

  const clients = db
    .prepare(
      `SELECT id, name, slug, lifecycle_stage FROM clients WHERE (name LIKE ? OR slug LIKE ?)${demoFilter} LIMIT ?`
    )
    .all(pattern, pattern, limit) as Array<{ id: string; name: string; slug: string; lifecycle_stage: string }>
  for (const c of clients) {
    results.push({
      id: c.id,
      kind: 'client',
      title: c.name,
      subtitle: c.lifecycle_stage,
      meta: c.slug,
    })
  }

  const projects = db
    .prepare(
      `SELECT id, name, slug, status FROM projects WHERE (name LIKE ? OR slug LIKE ?)${demoFilter} LIMIT ?`
    )
    .all(pattern, pattern, limit) as Array<{ id: string; name: string; slug: string; status: string }>
  for (const p of projects) {
    results.push({
      id: p.id,
      kind: 'project',
      title: p.name,
      subtitle: p.status,
      meta: p.slug,
    })
  }

  const tasks = db
    .prepare(
      `SELECT ti.task_id, ti.label, ti.status, p.name AS project_name, p.id AS project_id
       FROM task_index ti
       INNER JOIN projects p ON p.id = ti.project_id
       WHERE ti.label LIKE ?${includeDemo ? '' : ' AND p.is_demo = 0'}
       LIMIT ?`
    )
    .all(pattern, limit) as Array<{ task_id: string; label: string; status: string; project_name: string; project_id: string }>
  for (const t of tasks) {
    results.push({
      id: `${t.project_id}:${t.task_id}`,
      kind: 'task',
      title: t.label,
      subtitle: t.project_name,
      meta: t.status,
    })
  }

  const invoices = db
    .prepare(
      `SELECT i.id, i.number, i.status, c.name AS client_name
       FROM invoices i
       INNER JOIN clients c ON c.id = i.client_id
       WHERE (i.number LIKE ? OR c.name LIKE ?)${includeDemo ? '' : ' AND i.is_demo = 0'}
       LIMIT ?`
    )
    .all(pattern, pattern, limit) as Array<{ id: string; number: string; status: string; client_name: string }>
  for (const inv of invoices) {
    results.push({
      id: inv.id,
      kind: 'invoice',
      title: inv.number,
      subtitle: inv.client_name,
      meta: inv.status,
    })
  }

  return results.slice(0, limit)
}

export function getContextForProject(
  db: Database.Database,
  projectId: string
): { client_name: string | null; retainer_burn_percent: number | null; retainer_name: string | null } | null {
  const project = db.prepare('SELECT client_id, name FROM projects WHERE id = ?').get(projectId) as
    | { client_id: string | null; name: string }
    | undefined
  if (!project) return null

  let clientName: string | null = null
  if (project.client_id) {
    const client = db.prepare('SELECT name FROM clients WHERE id = ?').get(project.client_id) as
      | { name: string }
      | undefined
    clientName = client?.name ?? null
  }

  let retainerBurn: number | null = null
  let retainerName: string | null = null
  if (project.client_id) {
    const retainer = db
      .prepare(
        `SELECT id FROM retainers
         WHERE client_id = ? AND status = 'active'
         ORDER BY updated_at DESC LIMIT 1`
      )
      .get(project.client_id) as { id: string } | undefined
    if (retainer) {
      const burn = getRetainerBurnById(db, retainer.id, true)
      if (burn) {
        retainerBurn = burn.hours_burn_percent ?? burn.elapsed_percent
        retainerName = burn.name
      }
    }
  }

  return { client_name: clientName, retainer_burn_percent: retainerBurn, retainer_name: retainerName }
}
