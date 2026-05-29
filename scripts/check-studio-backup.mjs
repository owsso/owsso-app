#!/usr/bin/env node
/**
 * Studio SQLite backup + restore drill (Phase R DoD).
 */
import { mkdtempSync, rmSync, unlinkSync, existsSync, mkdirSync, copyFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { tmpdir } from 'node:os'
import Database from 'better-sqlite3'
import { openStudioDb, runMigrations, seedStudioDb } from './lib/studio-seed.mjs'

function integrityCheck(dbPath) {
  const db = new Database(dbPath, { readonly: true })
  const row = db.pragma('integrity_check', { simple: true })
  db.close()
  if (row !== 'ok') throw new Error(`integrity_check failed: ${row}`)
}

async function runBackup(sourceDb, destPath) {
  mkdirSync(dirname(destPath), { recursive: true })
  await sourceDb.backup(destPath)
}

async function main() {
  const dir = mkdtempSync(join(tmpdir(), 'owsso-studio-backup-'))
  const dbPath = join(dir, 'studio.db')
  const backupPath = join(dir, 'studio-backup.db')

  try {
    const db = openStudioDb(dbPath)
    runMigrations(db)
    seedStudioDb(db, { scale: 1 })
    db.prepare(`INSERT INTO settings(key, value) VALUES('backup_drill', 'pre')`).run()
    await runBackup(db, backupPath)
    db.close()

    integrityCheck(backupPath)

    const live = new Database(dbPath)
    live.prepare(`UPDATE settings SET value = 'mutated' WHERE key = 'backup_drill'`).run()
    live.close()

    for (const path of [dbPath, `${dbPath}-wal`, `${dbPath}-shm`]) {
      if (existsSync(path)) unlinkSync(path)
    }

    copyFileSync(backupPath, dbPath)
    integrityCheck(dbPath)

    const verify = new Database(dbPath, { readonly: true })
    const marker = verify.prepare(`SELECT value FROM settings WHERE key = 'backup_drill'`).get()
    verify.close()

    if (marker?.value !== 'pre') {
      throw new Error(`expected restored marker "pre", got ${marker?.value}`)
    }

    console.log('studio backup drill checks passed')
    console.log(`workspace: ${dir}`)
  } finally {
    try {
      rmSync(dir, { recursive: true, force: true })
    } catch {
      /* Windows may keep SQLite handles briefly; drill still passed */
    }
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
