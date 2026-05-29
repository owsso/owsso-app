import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import Database from 'better-sqlite3'
import { describe, it, expect } from 'vitest'
import { runStudioMigrations } from '../src/main/studio/migrations'
import { copySqliteDatabaseSync, integrityCheckDatabase } from '../src/main/studio/sqlite-backup'

describe('studio database backup helpers', () => {
  it('copies a sqlite database and passes integrity_check', () => {
    const dir = mkdtempSync(join(tmpdir(), 'owsso-backup-'))
    const sourcePath = join(dir, 'studio.db')
    const backupPath = join(dir, 'studio-backup.db')

    try {
      const db = new Database(sourcePath)
      db.pragma('foreign_keys = ON')
      runStudioMigrations(db)
      db.prepare(`INSERT INTO settings(key, value) VALUES('drill_marker', 'phase-r')`).run()
      db.pragma('wal_checkpoint(TRUNCATE)')
      db.close()

      copySqliteDatabaseSync(sourcePath, backupPath)
      expect(integrityCheckDatabase(backupPath).ok).toBe(true)

      const restored = new Database(backupPath, { readonly: true })
      const marker = restored.prepare(`SELECT value FROM settings WHERE key = 'drill_marker'`).get() as
        | { value: string }
        | undefined
      restored.close()
      expect(marker?.value).toBe('phase-r')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
