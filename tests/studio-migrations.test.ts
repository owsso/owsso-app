import { randomUUID } from 'node:crypto'
import Database from 'better-sqlite3'
import { describe, it, expect } from 'vitest'
import {
  getCurrentSchemaVersion,
  runStudioMigrations,
} from '../src/main/studio/migrations'
import { STUDIO_SCHEMA_VERSION } from '../src/main/studio/database'

function bootstrapSchemaV1(db: Database.Database): void {
  db.exec(`
    CREATE TABLE schema_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE clients (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      name_ar TEXT,
      lifecycle_stage TEXT NOT NULL DEFAULT 'lead',
      tax_rate REAL,
      currency TEXT NOT NULL DEFAULT 'USD',
      is_demo INTEGER NOT NULL DEFAULT 0,
      email TEXT,
      phone TEXT,
      notes TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE projects (
      id TEXT PRIMARY KEY,
      client_id TEXT REFERENCES clients(id),
      name TEXT NOT NULL,
      slug TEXT NOT NULL,
      drive_folder TEXT,
      tracker_path TEXT,
      service_type TEXT,
      template_id TEXT,
      parser_version INTEGER,
      status TEXT NOT NULL DEFAULT 'lead',
      is_demo INTEGER NOT NULL DEFAULT 0,
      is_personal INTEGER NOT NULL DEFAULT 0,
      folder_missing INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE task_index (
      project_id TEXT NOT NULL,
      task_id TEXT NOT NULL,
      milestone_id TEXT NOT NULL,
      label TEXT NOT NULL,
      status TEXT NOT NULL,
      due_date TEXT,
      pinned INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (project_id, task_id)
    );
  `)

  db.prepare(`INSERT INTO schema_meta(key, value) VALUES('schema_version', '1')`).run()

  const now = new Date().toISOString()
  const clientId = randomUUID()
  const projectId = randomUUID()
  db.prepare(
    `INSERT INTO clients (id, slug, name, lifecycle_stage, currency, is_demo, created_at, updated_at)
     VALUES (?, 'legacy-client', 'Legacy Client', 'active', 'USD', 0, ?, ?)`,
  ).run(clientId, now, now)
  db.prepare(
    `INSERT INTO projects (id, client_id, name, slug, status, is_demo, is_personal, folder_missing, created_at, updated_at)
     VALUES (?, ?, 'Legacy Project', 'legacy-project', 'active', 0, 0, 0, ?, ?)`,
  ).run(projectId, clientId, now, now)
  db.prepare(
    `INSERT INTO settings(key, value) VALUES('fx_usd_egp', '49.00')`,
  ).run()
}

describe('studio schema migrations v1→v5', () => {
  it('upgrades a v1 database without losing seeded rows', () => {
    const db = new Database(':memory:')
    db.pragma('foreign_keys = ON')
    bootstrapSchemaV1(db)

    expect(getCurrentSchemaVersion(db)).toBe(1)

    runStudioMigrations(db)

    expect(getCurrentSchemaVersion(db)).toBe(STUDIO_SCHEMA_VERSION)

    const client = db.prepare(`SELECT name FROM clients WHERE slug = 'legacy-client'`).get() as
      | { name: string }
      | undefined
    expect(client?.name).toBe('Legacy Client')

    const project = db.prepare(`SELECT name FROM projects WHERE slug = 'legacy-project'`).get() as
      | { name: string }
      | undefined
    expect(project?.name).toBe('Legacy Project')

    const setting = db.prepare(`SELECT value FROM settings WHERE key = 'fx_usd_egp'`).get() as
      | { value: string }
      | undefined
    expect(setting?.value).toBe('49.00')

    const tables = db
      .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name`)
      .all()
      .map((row) => (row as { name: string }).name)

    expect(tables).toEqual(
      expect.arrayContaining([
        'clients',
        'projects',
        'invoices',
        'time_entries',
        'ledger_events',
        'invoice_sequences',
        'retainers',
        'client_timeline_events',
      ]),
    )

    db.close()
  })

  it('is idempotent when re-run on v5', () => {
    const db = new Database(':memory:')
    db.pragma('foreign_keys = ON')
    bootstrapSchemaV1(db)
    runStudioMigrations(db)
    runStudioMigrations(db)
    expect(getCurrentSchemaVersion(db)).toBe(STUDIO_SCHEMA_VERSION)
    db.close()
  })
})
