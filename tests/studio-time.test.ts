import Database from 'better-sqlite3'
import { describe, it, expect, beforeEach } from 'vitest'
import { runStudioMigrations } from '../src/main/studio/migrations'
import { createClient } from '../src/main/studio/clients-service'
import { createProject } from '../src/main/studio/projects-service'
import {
  startTimer,
  stopTimer,
  getActiveTimer,
  createTimeEntry,
} from '../src/main/studio/time-entries-service'
import {
  StudioTimerNotActiveError,
  StudioTimerAlreadyRunningError,
  StudioProjectReadonlyError,
} from '../src/main/studio/utils'

function openTestDb(): Database.Database {
  const db = new Database(':memory:')
  db.pragma('foreign_keys = ON')
  runStudioMigrations(db)
  return db
}

describe('studio time IPC services', () => {
  let db: Database.Database
  let projectId: string

  beforeEach(() => {
    db = openTestDb()
    const client = createClient(db, { name: 'Timer Co', currency: 'USD', lifecycle_stage: 'active' })
    const project = createProject(db, { name: 'Timer App', client_id: client.id, status: 'active' }, null)
    projectId = project.id
  })

  it('stopTimer throws when no timer active', () => {
    expect(() => stopTimer(db)).toThrow(StudioTimerNotActiveError)
  })

  it('startTimer rejects second concurrent timer', () => {
    startTimer(db, { projectId, taskId: 't-1' })
    expect(() => startTimer(db, { projectId, taskId: 't-2' })).toThrow(StudioTimerAlreadyRunningError)
  })

  it('stopTimer persists billable entry and clears active timer', () => {
    startTimer(db, { projectId, taskId: 'task-abc', billable: true })
    const entry = stopTimer(db)
    expect(entry.duration_minutes).toBeGreaterThan(0)
    expect(entry.task_id).toBe('task-abc')
    expect(getActiveTimer(db)).toBeNull()
  })

  it('blocks time tracking on done projects', () => {
    db.prepare(`UPDATE projects SET status = 'done' WHERE id = ?`).run(projectId)
    expect(() => startTimer(db, { projectId })).toThrow(StudioProjectReadonlyError)
  })

  it('demo entries excluded from live stats query pattern', () => {
    createTimeEntry(db, {
      project_id: projectId,
      task_id: 'demo-task',
      started_at: new Date(Date.now() - 3600000).toISOString(),
      ended_at: new Date().toISOString(),
      duration_minutes: 60,
      billable: true,
      source: 'manual',
      is_demo: true,
    })
    const live = db
      .prepare(`SELECT COUNT(*) AS c FROM time_entries WHERE is_demo = 0 AND billable = 1`)
      .get() as { c: number }
    expect(live.c).toBe(0)
  })
})
