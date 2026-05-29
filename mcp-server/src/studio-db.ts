import Database from 'better-sqlite3'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { mkdirSync } from 'node:fs'

export function resolveStudioDbPath(): string {
  if (process.env.OWSSO_STUDIO_DB_PATH) return process.env.OWSSO_STUDIO_DB_PATH
  const appData = process.env.APPDATA || join(homedir(), 'AppData', 'Roaming')
  return join(appData, 'Owsso OS', 'data', 'studio.db')
}

function openDb(readonly: boolean): Database.Database {
  const dbPath = resolveStudioDbPath()
  mkdirSync(join(dbPath, '..'), { recursive: true })
  const db = new Database(dbPath, { readonly, fileMustExist: false })
  db.pragma('foreign_keys = ON')
  return db
}

export function openStudioDbReadonly(): Database.Database {
  return openDb(true)
}

export function openStudioDbWritable(): Database.Database {
  return openDb(false)
}

export function resolveStudioProjectId(
  db: Database.Database,
  projectRoot: string,
  projectsRoot: string | null
): string | null {
  if (!projectsRoot) return null
  const normalizedRoot = projectsRoot.replace(/\\/g, '/').replace(/\/$/, '')
  const normalizedProject = projectRoot.replace(/\\/g, '/').replace(/\/$/, '')

  const rows = db
    .prepare('SELECT id, drive_folder, tracker_path FROM projects')
    .all() as Array<{ id: string; drive_folder: string | null; tracker_path: string | null }>

  for (const p of rows) {
    if (p.drive_folder) {
      const abs = `${normalizedRoot}/${p.drive_folder.replace(/\\/g, '/').replace(/^\//, '')}`.replace(/\/$/, '')
      if (abs === normalizedProject) return p.id
    }
    if (p.tracker_path && normalizedProject.endsWith(p.tracker_path.replace(/\\/g, '/'))) return p.id
  }
  return null
}
