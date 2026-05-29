#!/usr/bin/env node
/**
 * Seed compliance + finance settings (IMP-S-02).
 */
import { parseArgs } from 'node:util'
import {
  openStudioDb,
  resolveStudioDbPath,
  runMigrations,
  seedCompliance,
} from './lib/studio-seed.mjs'

const { values } = parseArgs({
  options: {
    db: { type: 'string' },
  },
  allowPositionals: false,
})

const dbPath = resolveStudioDbPath(values.db)
const db = openStudioDb(dbPath)
runMigrations(db)
seedCompliance(db)
db.close()

console.log(`seed:compliance complete`)
console.log(`database: ${dbPath}`)
