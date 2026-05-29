import {
  copyFileSync,
  existsSync,
  mkdirSync,
} from 'node:fs'
import { dirname } from 'node:path'
import Database from 'better-sqlite3'

function sidecarPaths(dbPath: string): string[] {
  return [`${dbPath}-wal`, `${dbPath}-shm`].filter((path) => existsSync(path))
}

export function integrityCheckDatabase(dbPath: string): { ok: true } | { ok: false; error: string } {
  try {
    const db = new Database(dbPath, { readonly: true })
    const row = db.pragma('integrity_check', { simple: true }) as string
    db.close()
    if (row !== 'ok') {
      return { ok: false, error: String(row) }
    }
    return { ok: true }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) }
  }
}

export async function backupDatabaseToFile(
  sourceDb: Database.Database,
  destPath: string,
): Promise<void> {
  mkdirSync(dirname(destPath), { recursive: true })
  await sourceDb.backup(destPath)
}

export async function copySqliteDatabase(sourcePath: string, destPath: string): Promise<void> {
  mkdirSync(dirname(destPath), { recursive: true })
  const source = new Database(sourcePath, { readonly: true })
  try {
    await backupDatabaseToFile(source, destPath)
  } finally {
    source.close()
  }
}

export function copySqliteDatabaseSync(sourcePath: string, destPath: string): void {
  mkdirSync(dirname(destPath), { recursive: true })
  copyFileSync(sourcePath, destPath)
  for (const sidecar of sidecarPaths(sourcePath)) {
    copyFileSync(sidecar, `${destPath}${sidecar.slice(sourcePath.length)}`)
  }
}
