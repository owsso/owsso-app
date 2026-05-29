#!/usr/bin/env node
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { openStudioDb, runMigrations, seedStudioDb, seedCompliance } from './lib/studio-seed.mjs'

const dir = mkdtempSync(join(tmpdir(), 'owsso-seed-check-'))
const dbPath = join(dir, 'studio.db')

try {
  const db = openStudioDb(dbPath)
  runMigrations(db)
  const result = seedStudioDb(db, { scale: 1 })
  seedCompliance(db)

  const clients = db.prepare('SELECT COUNT(*) AS c FROM clients WHERE is_demo = 1').get().c
  const projects = db.prepare('SELECT COUNT(*) AS c FROM projects WHERE is_demo = 1').get().c

  if (clients !== 10) throw new Error(`expected 10 demo clients, got ${clients}`)
  if (projects !== 10) throw new Error(`expected 10 demo projects, got ${projects}`)
  if (result.clients !== 10 || result.projects !== 10) {
    throw new Error(`seed counts mismatch: ${JSON.stringify(result)}`)
  }

  db.close()
  console.log('seed studio checks passed')
} finally {
  rmSync(dir, { recursive: true, force: true })
}
