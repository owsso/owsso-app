#!/usr/bin/env node
/**
 * Seed studio.db with demo clients + projects (IMP-S-01).
 * Usage: npm run seed:studio [-- --scale=50] [-- --db=path]
 */
import { parseArgs } from 'node:util'
import {
  openStudioDb,
  resolveStudioDbPath,
  runMigrations,
  seedStudioDb,
} from './lib/studio-seed.mjs'

const { values } = parseArgs({
  options: {
    scale: { type: 'string', default: '1' },
    db: { type: 'string' },
  },
  allowPositionals: false,
})

const scale = Math.max(1, Number.parseInt(values.scale, 10) || 1)
const dbPath = resolveStudioDbPath(values.db)
const db = openStudioDb(dbPath)
runMigrations(db)
const result = seedStudioDb(db, { scale })
db.close()

console.log(`seed:studio complete — ${result.clients} clients, ${result.projects} projects`)
console.log(`database: ${dbPath}`)
