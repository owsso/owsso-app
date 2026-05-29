import { app } from 'electron'
import {
  existsSync,
  mkdirSync,
  readdirSync,
  statSync,
  unlinkSync,
} from 'node:fs'
import { join } from 'node:path'
import {
  checkpointStudioDatabase,
  closeStudioDatabase,
  getStudioDbPath,
  openStudioDatabase,
} from './database'
import { runStudioMigrations } from './migrations'
import { backupDatabaseToFile, copySqliteDatabase, integrityCheckDatabase } from './sqlite-backup'

export { copySqliteDatabase, integrityCheckDatabase } from './sqlite-backup'

export function getStudioBackupsDir(): string {
  return join(app.getPath('userData'), 'backups')
}

export async function createStudioDatabaseBackup(label = 'manual'): Promise<{
  backupPath: string
  integrity: { ok: true } | { ok: false; error: string }
}> {
  checkpointStudioDatabase()
  const dbPath = getStudioDbPath()
  if (!existsSync(dbPath)) {
    const bootstrap = openStudioDatabase()
    runStudioMigrations(bootstrap)
    checkpointStudioDatabase()
  }

  const backupsDir = getStudioBackupsDir()
  mkdirSync(backupsDir, { recursive: true })
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const backupPath = join(backupsDir, `studio-${label}-${stamp}.db`)
  const db = openStudioDatabase()
  await backupDatabaseToFile(db, backupPath)
  checkpointStudioDatabase()
  const integrity = integrityCheckDatabase(backupPath)
  return { backupPath, integrity }
}

export async function restoreStudioDatabaseBackup(backupPath: string): Promise<{
  restoredPath: string
  integrity: { ok: true } | { ok: false; error: string }
}> {
  if (!existsSync(backupPath)) {
    throw new Error(`Backup file not found: ${backupPath}`)
  }

  const preRestore = integrityCheckDatabase(backupPath)
  if (!preRestore.ok) {
    throw new Error(`Backup failed integrity check: ${preRestore.error}`)
  }

  closeStudioDatabase()
  const dbPath = getStudioDbPath()
  mkdirSync(join(dbPath, '..'), { recursive: true })

  for (const path of [dbPath, `${dbPath}-wal`, `${dbPath}-shm`]) {
    if (existsSync(path)) unlinkSync(path)
  }

  await copySqliteDatabase(backupPath, dbPath)

  const db = openStudioDatabase()
  runStudioMigrations(db)
  checkpointStudioDatabase()

  const integrity = integrityCheckDatabase(dbPath)
  return { restoredPath: dbPath, integrity }
}

export function listStudioDatabaseBackups(): Array<{ path: string; mtimeMs: number; size: number }> {
  const backupsDir = getStudioBackupsDir()
  if (!existsSync(backupsDir)) return []
  return readdirSync(backupsDir)
    .filter((name) => name.endsWith('.db'))
    .map((name) => {
      const path = join(backupsDir, name)
      const st = statSync(path)
      return { path, mtimeMs: st.mtimeMs, size: st.size }
    })
    .sort((a, b) => b.mtimeMs - a.mtimeMs)
}
