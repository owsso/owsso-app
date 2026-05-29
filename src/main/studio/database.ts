import Database from 'better-sqlite3'
import { app } from 'electron'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

export const STUDIO_SCHEMA_VERSION = 5

let db: Database.Database | null = null

export function getStudioDbPath(): string {
  const override = process.env.OWSSO_STUDIO_DB_PATH
  if (override) return override
  return join(app.getPath('userData'), 'data', 'studio.db')
}

export function openStudioDatabase(): Database.Database {
  if (db) return db

  const dbPath = getStudioDbPath()
  mkdirSync(join(app.getPath('userData'), 'data'), { recursive: true })

  db = new Database(dbPath)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')

  return db
}

export function checkpointStudioDatabase(): void {
  if (!db) return
  try {
    db.pragma('wal_checkpoint(TRUNCATE)')
  } catch {
    /* best-effort */
  }
}

export function closeStudioDatabase(): void {
  if (!db) return
  checkpointStudioDatabase()
  db.close()
  db = null
}
