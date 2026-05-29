import { randomUUID } from 'node:crypto'
import Database from 'better-sqlite3'
import { describe, it, expect, beforeEach } from 'vitest'
import { runStudioMigrations } from '../src/main/studio/migrations'
import {
  buildTodayPayload,
  searchStudio,
  isAgentKillSwitchActive,
  StudioValidationError,
} from '@owsso/studio-data'
import { createClient } from '../src/main/studio/clients-service'
import { createProject } from '../src/main/studio/projects-service'

function openTestDb(): Database.Database {
  const db = new Database(':memory:')
  db.pragma('foreign_keys = ON')
  runStudioMigrations(db)
  return db
}

function seedLiveTask(db: Database.Database, projectId: string, label: string, status: string, pinned: number) {
  const now = new Date().toISOString()
  db.prepare(
    `INSERT INTO task_index (project_id, task_id, milestone_id, label, status, due_date, pinned, updated_at)
     VALUES (?, ?, 'm1', ?, ?, ?, ?, ?)`
  ).run(projectId, `task-${label.replace(/\s/g, '-')}`, label, status, now, pinned, now)
}

describe('studio Today & Search IPC services', () => {
  let db: Database.Database
  let projectId: string

  beforeEach(() => {
    db = openTestDb()
    const client = createClient(db, { name: 'Acme', currency: 'USD', lifecycle_stage: 'active' })
    const project = createProject(db, { name: 'Acme Site', client_id: client.id, status: 'active' }, null)
    projectId = project.id
    seedLiveTask(db, projectId, 'Acme focus task', 'todo', 1)
    seedLiveTask(db, projectId, 'Acme blocked agent', 'blocked', 0)

    const now = new Date().toISOString()
    db.prepare(
      `INSERT INTO invoices (id, client_id, number, status, created_by, currency, total, is_demo, created_at, updated_at)
       VALUES (?, ?, 'INV-001', 'approved', 'human', 'USD', 1000, 0, ?, ?)`
    ).run(randomUUID(), client.id, now, now)
    db.prepare(
      `INSERT INTO invoices (id, client_id, number, status, created_by, currency, total, is_demo, created_at, updated_at)
       VALUES (?, ?, 'INV-DRAFT-1', 'draft', 'agent', 'USD', 500, 0, ?, ?)`
    ).run(randomUUID(), client.id, now, now)
  })

  it('searchStudio rejects empty query', () => {
    expect(() => searchStudio(db, { q: '' })).toThrow(StudioValidationError)
  })

  it('searchStudio rejects single-character query', () => {
    expect(() => searchStudio(db, { q: 'a' })).toThrow(StudioValidationError)
  })

  it('searchStudio returns client matches', () => {
    const results = searchStudio(db, { q: 'Acme', includeDemo: false })
    expect(results.some((r) => r.kind === 'client' && r.title === 'Acme')).toBe(true)
  })

  it('buildTodayPayload caps focus tasks at 3', () => {
    for (let i = 0; i < 5; i++) {
      seedLiveTask(db, projectId, `Extra task ${i}`, 'todo', 0)
    }
    const payload = buildTodayPayload(db, { includeDemo: false })
    expect(payload.focusTasks.length).toBeLessThanOrEqual(3)
  })

  it('buildTodayPayload includes agent queue and invoice queues', () => {
    const payload = buildTodayPayload(db, { includeDemo: false })
    expect(payload.agentQueue.some((a) => a.status === 'blocked')).toBe(true)
    expect(payload.needsSend.length).toBeGreaterThan(0)
    expect(payload.draftsToReview.every((d) => d.created_by === 'agent')).toBe(true)
  })

  it('isAgentKillSwitchActive reads settings flag', () => {
    expect(isAgentKillSwitchActive(db)).toBe(false)
    db.prepare(`INSERT INTO settings(key, value) VALUES('agent_kill_switch', 'true')`).run()
    expect(isAgentKillSwitchActive(db)).toBe(true)
  })

  it('buildTodayPayload is db-only aggregation', () => {
    const payload = buildTodayPayload(db)
    expect(payload.generatedAt).toMatch(/^\d{4}-/)
    expect(Object.keys(payload)).not.toContain('tracker')
  })
})
