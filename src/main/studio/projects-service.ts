import type Database from 'better-sqlite3'
import {
  ProjectCreateSchema,
  ProjectFsmStatusSchema,
  ProjectUpdateSchema,
} from '@owsso/studio-types'
import { mapProjectRow, type StudioProjectRow } from './mappers'
import { computeFolderMissing } from './folder-sync'
import {
  StudioNotFoundError,
  StudioLockedError,
  StudioValidationError,
  newId,
  nextDuplicateSlug,
  nowIso,
  slugifyName,
} from './utils'

function listProjectSlugsForClient(db: Database.Database, clientId: string | null): Set<string> {
  if (!clientId) {
    const rows = db.prepare('SELECT slug FROM projects WHERE client_id IS NULL').all() as Array<{ slug: string }>
    return new Set(rows.map((r) => r.slug))
  }
  const rows = db
    .prepare('SELECT slug FROM projects WHERE client_id = ?')
    .all(clientId) as Array<{ slug: string }>
  return new Set(rows.map((r) => r.slug))
}

function insertProjectTimeline(
  db: Database.Database,
  clientId: string | null,
  title: string,
  isDemo: boolean,
  occurredAt: string
): void {
  if (!clientId) return
  db.prepare(
    `INSERT INTO client_timeline_events (
      id, client_id, event_type, title, body, occurred_at, meta_json, is_demo, created_at
    ) VALUES (?, ?, 'project', ?, NULL, ?, NULL, ?, ?)`
  ).run(newId(), clientId, title, occurredAt, isDemo ? 1 : 0, occurredAt)
}

export function createProject(
  db: Database.Database,
  raw: unknown,
  projectsRoot: string | null
) {
  const parsed = ProjectCreateSchema.safeParse(raw)
  if (!parsed.success) throw new StudioValidationError(parsed.error.message)

  const now = nowIso()
  const id = newId()
  const taken = listProjectSlugsForClient(db, parsed.data.client_id ?? null)
  const baseSlug = parsed.data.slug?.trim() || slugifyName(parsed.data.name)
  const slug = nextDuplicateSlug(baseSlug, taken)
  const status = ProjectFsmStatusSchema.parse(parsed.data.status ?? 'lead')
  const folderMissing = computeFolderMissing(projectsRoot, parsed.data.drive_folder ?? null)

  db.prepare(
    `INSERT INTO projects (
      id, client_id, name, slug, drive_folder, tracker_path,
      service_type, template_id, parser_version, status,
      is_demo, is_personal, folder_missing, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    parsed.data.client_id ?? null,
    parsed.data.name,
    slug,
    parsed.data.drive_folder ?? null,
    parsed.data.tracker_path ?? null,
    parsed.data.service_type ?? null,
    parsed.data.template_id ?? null,
    parsed.data.parser_version ?? null,
    status,
    parsed.data.is_demo ? 1 : 0,
    parsed.data.is_personal ? 1 : 0,
    folderMissing ? 1 : 0,
    now,
    now
  )

  insertProjectTimeline(
    db,
    parsed.data.client_id ?? null,
    `Project created: ${parsed.data.name}`,
    parsed.data.is_demo ?? false,
    now
  )

  const row = db.prepare('SELECT * FROM projects WHERE id = ?').get(id) as StudioProjectRow
  return mapProjectRow(row)
}

export function updateProject(db: Database.Database, raw: unknown, projectsRoot: string | null) {
  const parsed = ProjectUpdateSchema.safeParse(raw)
  if (!parsed.success) throw new StudioValidationError(parsed.error.message)

  const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(parsed.data.id) as
    | StudioProjectRow
    | undefined
  if (!existing) throw new StudioNotFoundError()
  if (existing.updated_at !== parsed.data.expected_updated_at) throw new StudioLockedError()

  const patch = { ...parsed.data.patch }
  if (patch.status) patch.status = ProjectFsmStatusSchema.parse(patch.status)

  let slug = existing.slug
  if (patch.slug || patch.name) {
    const clientId = patch.client_id !== undefined ? patch.client_id : existing.client_id
    const taken = listProjectSlugsForClient(db, clientId)
    taken.delete(existing.slug)
    const base = patch.slug?.trim() || slugifyName(patch.name ?? existing.name)
    slug = nextDuplicateSlug(base, taken)
  }

  const driveFolder = patch.drive_folder !== undefined ? patch.drive_folder : existing.drive_folder
  const folderMissing = computeFolderMissing(projectsRoot, driveFolder)
  const now = nowIso()

  db.prepare(
    `UPDATE projects SET
      client_id = ?,
      name = ?,
      slug = ?,
      drive_folder = ?,
      tracker_path = ?,
      service_type = ?,
      template_id = ?,
      parser_version = ?,
      status = ?,
      is_personal = ?,
      folder_missing = ?,
      updated_at = ?
    WHERE id = ?`
  ).run(
    patch.client_id !== undefined ? patch.client_id : existing.client_id,
    patch.name ?? existing.name,
    slug,
    driveFolder,
    patch.tracker_path !== undefined ? patch.tracker_path : existing.tracker_path,
    patch.service_type !== undefined ? patch.service_type : existing.service_type,
    patch.template_id !== undefined ? patch.template_id : existing.template_id,
    patch.parser_version !== undefined ? patch.parser_version : existing.parser_version,
    patch.status ?? existing.status,
    patch.is_personal !== undefined ? (patch.is_personal ? 1 : 0) : existing.is_personal,
    folderMissing ? 1 : 0,
    now,
    parsed.data.id
  )

  const row = db.prepare('SELECT * FROM projects WHERE id = ?').get(parsed.data.id) as StudioProjectRow
  return mapProjectRow(row)
}

export function refreshProjectFolder(
  db: Database.Database,
  id: string,
  projectsRoot: string | null
) {
  const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(id) as StudioProjectRow | undefined
  if (!existing) throw new StudioNotFoundError()

  const folderMissing = computeFolderMissing(projectsRoot, existing.drive_folder)
  const now = nowIso()
  db.prepare('UPDATE projects SET folder_missing = ?, updated_at = ? WHERE id = ?').run(
    folderMissing ? 1 : 0,
    now,
    id
  )

  const row = db.prepare('SELECT * FROM projects WHERE id = ?').get(id) as StudioProjectRow
  return mapProjectRow(row)
}

export function deleteProject(db: Database.Database, id: string) {
  const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(id) as StudioProjectRow | undefined
  if (!existing) throw new StudioNotFoundError()
  db.prepare('DELETE FROM task_index WHERE project_id = ?').run(id)
  const result = db.prepare('DELETE FROM projects WHERE id = ?').run(id)
  return { deleted: result.changes > 0 }
}
