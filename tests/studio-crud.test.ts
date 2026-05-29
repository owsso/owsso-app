import Database from 'better-sqlite3'
import { runStudioMigrations } from '../src/main/studio/migrations'
import { createClient, updateClient, deleteClient } from '../src/main/studio/clients-service'
import { createProject, updateProject, refreshProjectFolder } from '../src/main/studio/projects-service'
import { describe, it, expect, beforeEach } from 'vitest'
import { StudioLockedError, StudioClientHasProjectsError, StudioNotFoundError } from '../src/main/studio/utils'

function openTestDb(): Database.Database {
  const db = new Database(':memory:')
  db.pragma('foreign_keys = ON')
  runStudioMigrations(db)
  return db
}

describe('studio CRUD error paths', () => {
  let db: Database.Database

  beforeEach(() => {
    db = openTestDb()
  })

  it('createClient rejects invalid payload', () => {
    expect(() => createClient(db, { name: '' })).toThrow(/STUDIO_VALIDATION/)
  })

  it('updateClient returns STUDIO_LOCKED on stale expected_updated_at', () => {
    const client = createClient(db, { name: 'Acme Co', currency: 'USD', lifecycle_stage: 'lead' })
    expect(() =>
      updateClient(db, {
        id: client.id,
        expected_updated_at: '2000-01-01T00:00:00.000Z',
        patch: { name: 'Acme Updated' },
      })
    ).toThrow(StudioLockedError)
  })

  it('deleteClient blocks when open projects exist', () => {
    const client = createClient(db, { name: 'Beta LLC', currency: 'USD', lifecycle_stage: 'active' })
    createProject(db, {
      name: 'Beta Site',
      client_id: client.id,
      status: 'active',
      currency: undefined,
    } as never, null)
    expect(() => deleteClient(db, client.id)).toThrow(StudioClientHasProjectsError)
  })

  it('deleteClient succeeds when only done projects remain', () => {
    const client = createClient(db, { name: 'Gamma Inc', currency: 'USD', lifecycle_stage: 'active' })
    const project = createProject(
      db,
      { name: 'Gamma Archive', client_id: client.id, status: 'done' },
      null
    )
    expect(project.status).toBe('done')
    const result = deleteClient(db, client.id)
    expect(result.deleted).toBe(true)
  })

  it('projects:get equivalent throws not found on refresh', () => {
    expect(() => refreshProjectFolder(db, '00000000-0000-4000-8000-000000000099', null)).toThrow(
      StudioNotFoundError
    )
  })

  it('updateProject locks on stale timestamp', () => {
    const client = createClient(db, { name: 'Delta', currency: 'USD', lifecycle_stage: 'lead' })
    const project = createProject(db, { name: 'Delta App', client_id: client.id, status: 'lead' }, null)
    expect(() =>
      updateProject(
        db,
        {
          id: project.id,
          expected_updated_at: '1999-01-01T00:00:00.000Z',
          patch: { name: 'Renamed' },
        },
        null
      )
    ).toThrow(StudioLockedError)
  })

  it('auto-generates slug with -2 suffix on duplicate client names', () => {
    const first = createClient(db, { name: 'Helio Apps', currency: 'USD', lifecycle_stage: 'lead' })
    const second = createClient(db, { name: 'Helio Apps', currency: 'USD', lifecycle_stage: 'lead' })
    expect(first.slug).toBe('helio-apps')
    expect(second.slug).toBe('helio-apps-2')
  })

  it('marks folder_missing when drive path absent', () => {
    const client = createClient(db, { name: 'Epsilon', currency: 'USD', lifecycle_stage: 'lead' })
    const project = createProject(
      db,
      {
        name: 'Missing Folder',
        client_id: client.id,
        drive_folder: 'Client/does-not-exist',
        status: 'lead',
      },
      'C:/fake-root'
    )
    expect(project.folder_missing).toBe(true)
    const refreshed = refreshProjectFolder(db, project.id, 'C:/fake-root')
    expect(refreshed.folder_missing).toBe(true)
  })
})
