#!/usr/bin/env node
/**
 * Perf smoke: seed studio.db at scale=50 and verify Today cockpit queries < 8s (IMP-R-02).
 */
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { performance } from 'node:perf_hooks'
import { createRequire } from 'node:module'
import { openStudioDb, runMigrations, seedStudioDb } from './lib/studio-seed.mjs'

const require = createRequire(import.meta.url)
const { buildTodayPayload } = require('../packages/studio-data/dist/today.js')
const { searchStudio } = require('../packages/studio-data/dist/search.js')

const SCALE = Number.parseInt(process.env.OWSSO_PERF_SCALE || '50', 10)
const BUDGET_MS = Number.parseInt(process.env.OWSSO_TTA_BUDGET_MS || '8000', 10)

function main() {
  const dir = mkdtempSync(join(tmpdir(), 'owsso-perf-'))
  const dbPath = join(dir, 'studio.db')
  let db

  try {
    db = openStudioDb(dbPath)
    runMigrations(db)
    const seeded = seedStudioDb(db, { scale: SCALE })

    const projects = db.prepare('SELECT COUNT(*) AS c FROM projects WHERE is_demo = 1').get().c
    const tasks = db.prepare('SELECT COUNT(*) AS c FROM task_index').get().c
    const timeEntries = db.prepare('SELECT COUNT(*) AS c FROM time_entries WHERE is_demo = 1').get().c
    const ledgerEvents = db.prepare('SELECT COUNT(*) AS c FROM ledger_events WHERE is_demo = 1').get().c

    if (projects < 100) {
      throw new Error(`expected >= 100 demo projects at scale=${SCALE}, got ${projects}`)
    }
    if (tasks < 500) {
      throw new Error(`expected >= 500 indexed tasks at scale=${SCALE}, got ${tasks}`)
    }

    const started = performance.now()
    const today = buildTodayPayload(db, { includeDemo: true })
    const searchResults = searchStudio(db, { q: 'scale task', includeDemo: true, limit: 20 })
    const elapsed = performance.now() - started

    if (!today.focusTasks) {
      throw new Error('buildTodayPayload returned no focusTasks')
    }
    if (!Array.isArray(searchResults)) {
      throw new Error('searchStudio did not return results')
    }
    if (elapsed > BUDGET_MS) {
      throw new Error(`time-to-action ${elapsed.toFixed(0)}ms exceeds budget ${BUDGET_MS}ms`)
    }

    console.log('seed studio perf checks passed')
    console.log(
      JSON.stringify(
        {
          scale: SCALE,
          projects,
          tasks,
          timeEntries,
          ledgerEvents,
          seeded,
          timeToActionMs: Math.round(elapsed),
          budgetMs: BUDGET_MS,
          focusTasks: today.focusTasks.length,
          searchHits: searchResults.length,
        },
        null,
        2,
      ),
    )
  } finally {
    if (db) db.close()
    try {
      rmSync(dir, { recursive: true, force: true })
    } catch {
      /* ignore Windows file lock during temp cleanup */
    }
  }
}

main()
