import { existsSync } from 'node:fs'
import { join } from 'node:path'
import type Database from 'better-sqlite3'
import type { StudioProjectRow } from './mappers'

export function resolveProjectFolder(projectsRoot: string | null, driveFolder: string | null): string | null {
  if (!projectsRoot || !driveFolder) return null
  return join(projectsRoot, driveFolder)
}

export function computeFolderMissing(projectsRoot: string | null, driveFolder: string | null): boolean {
  const abs = resolveProjectFolder(projectsRoot, driveFolder)
  if (!abs) return Boolean(driveFolder)
  return !existsSync(abs)
}

export function syncProjectFolderFlag(
  db: Database.Database,
  projectId: string,
  projectsRoot: string | null
): StudioProjectRow | undefined {
  const row = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId) as StudioProjectRow | undefined
  if (!row) return undefined
  const missing = computeFolderMissing(projectsRoot, row.drive_folder)
  if ((row.folder_missing === 1) !== missing) {
    db.prepare('UPDATE projects SET folder_missing = ?, updated_at = ? WHERE id = ?').run(
      missing ? 1 : 0,
      new Date().toISOString(),
      projectId
    )
    return db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId) as StudioProjectRow
  }
  return row
}

export function syncAllProjectFolders(db: Database.Database, projectsRoot: string | null): number {
  const rows = db.prepare('SELECT id, drive_folder, folder_missing FROM projects').all() as Array<{
    id: string
    drive_folder: string | null
    folder_missing: number
  }>
  let updated = 0
  const stmt = db.prepare('UPDATE projects SET folder_missing = ?, updated_at = ? WHERE id = ?')
  const now = new Date().toISOString()
  for (const row of rows) {
    const missing = computeFolderMissing(projectsRoot, row.drive_folder)
    if ((row.folder_missing === 1) !== missing) {
      stmt.run(missing ? 1 : 0, now, row.id)
      updated++
    }
  }
  return updated
}
