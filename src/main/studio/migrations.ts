import type Database from 'better-sqlite3'
import { STUDIO_SCHEMA_VERSION } from './database'

type Migration = {
  version: number
  up: (db: Database.Database) => void
}

const migrations: Migration[] = [
  {
    version: 1,
    up(db) {
      db.exec(`
        CREATE TABLE IF NOT EXISTS schema_meta (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS clients (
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

        CREATE TABLE IF NOT EXISTS projects (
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

        CREATE TABLE IF NOT EXISTS settings (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS task_index (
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

        CREATE INDEX IF NOT EXISTS idx_projects_client ON projects(client_id);
        CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
        CREATE INDEX IF NOT EXISTS idx_task_index_status ON task_index(status);
      `)
    },
  },
  {
    version: 2,
    up(db) {
      db.exec(`
        CREATE TABLE IF NOT EXISTS retainers (
          id TEXT PRIMARY KEY,
          client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
          project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
          name TEXT NOT NULL,
          hours_cap REAL,
          amount_cap REAL,
          currency TEXT NOT NULL DEFAULT 'USD',
          period_start TEXT,
          period_end TEXT,
          status TEXT NOT NULL DEFAULT 'active',
          is_demo INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS client_timeline_events (
          id TEXT PRIMARY KEY,
          client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
          event_type TEXT NOT NULL,
          title TEXT NOT NULL,
          body TEXT,
          occurred_at TEXT NOT NULL,
          meta_json TEXT,
          is_demo INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL
        );

        CREATE UNIQUE INDEX IF NOT EXISTS idx_projects_client_slug ON projects(client_id, slug);
        CREATE INDEX IF NOT EXISTS idx_retainers_client ON retainers(client_id);
        CREATE INDEX IF NOT EXISTS idx_timeline_client_occurred ON client_timeline_events(client_id, occurred_at DESC);
        CREATE INDEX IF NOT EXISTS idx_timeline_type ON client_timeline_events(event_type);
      `)
    },
  },
  {
    version: 3,
    up(db) {
      db.exec(`
        CREATE TABLE IF NOT EXISTS invoices (
          id TEXT PRIMARY KEY,
          client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
          project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
          number TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'draft',
          created_by TEXT NOT NULL DEFAULT 'human',
          currency TEXT NOT NULL DEFAULT 'USD',
          total REAL NOT NULL DEFAULT 0,
          is_demo INTEGER NOT NULL DEFAULT 0,
          approved_at TEXT,
          sent_at TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
        CREATE INDEX IF NOT EXISTS idx_invoices_created_by ON invoices(created_by);
        CREATE INDEX IF NOT EXISTS idx_invoices_client ON invoices(client_id);
      `)
    },
  },
  {
    version: 4,
    up(db) {
      db.exec(`
        CREATE TABLE IF NOT EXISTS time_entries (
          id TEXT PRIMARY KEY,
          project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
          task_id TEXT,
          client_id TEXT REFERENCES clients(id) ON DELETE SET NULL,
          started_at TEXT NOT NULL,
          ended_at TEXT,
          duration_minutes INTEGER,
          billable INTEGER NOT NULL DEFAULT 1,
          source TEXT NOT NULL DEFAULT 'timer',
          notes TEXT,
          is_demo INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_time_entries_project ON time_entries(project_id);
        CREATE INDEX IF NOT EXISTS idx_time_entries_task ON time_entries(task_id);
        CREATE INDEX IF NOT EXISTS idx_time_entries_client ON time_entries(client_id);
        CREATE INDEX IF NOT EXISTS idx_time_entries_demo ON time_entries(is_demo);
      `)
    },
  },
  {
    version: 5,
    up(db) {
      addInvoiceColumnIfMissing(db, `ALTER TABLE invoices ADD COLUMN subtotal REAL NOT NULL DEFAULT 0`)
      addInvoiceColumnIfMissing(db, `ALTER TABLE invoices ADD COLUMN tax_total REAL NOT NULL DEFAULT 0`)
      addInvoiceColumnIfMissing(db, `ALTER TABLE invoices ADD COLUMN tax_rate REAL`)
      addInvoiceColumnIfMissing(db, `ALTER TABLE invoices ADD COLUMN lines_json TEXT NOT NULL DEFAULT '[]'`)
      addInvoiceColumnIfMissing(db, `ALTER TABLE invoices ADD COLUMN notes TEXT`)
      addInvoiceColumnIfMissing(db, `ALTER TABLE invoices ADD COLUMN rejection_reason TEXT`)
      addInvoiceColumnIfMissing(db, `ALTER TABLE invoices ADD COLUMN correction_of TEXT REFERENCES invoices(id)`)
      addInvoiceColumnIfMissing(db, `ALTER TABLE invoices ADD COLUMN issued_at TEXT`)

      db.exec(`
        CREATE TABLE IF NOT EXISTS ledger_events (
          id TEXT PRIMARY KEY,
          event_type TEXT NOT NULL,
          client_id TEXT REFERENCES clients(id) ON DELETE SET NULL,
          invoice_id TEXT REFERENCES invoices(id) ON DELETE SET NULL,
          project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
          amount REAL,
          currency TEXT,
          metadata_json TEXT,
          correction_of TEXT REFERENCES ledger_events(id),
          is_demo INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_ledger_client ON ledger_events(client_id);
        CREATE INDEX IF NOT EXISTS idx_ledger_invoice ON ledger_events(invoice_id);
        CREATE INDEX IF NOT EXISTS idx_ledger_type ON ledger_events(event_type);

        CREATE TABLE IF NOT EXISTS invoice_sequences (
          year INTEGER PRIMARY KEY,
          last_seq INTEGER NOT NULL DEFAULT 0
        );
      `)
    },
  },
]

function addInvoiceColumnIfMissing(db: Database.Database, ddl: string): void {
  try {
    db.exec(ddl)
  } catch {
    /* column may already exist on re-run */
  }
}

export function getCurrentSchemaVersion(db: Database.Database): number {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `)
  const row = db.prepare(`SELECT value FROM schema_meta WHERE key = 'schema_version'`).get() as
    | { value: string }
    | undefined
  return row ? Number(row.value) : 0
}

export function runStudioMigrations(db: Database.Database): void {
  const current = getCurrentSchemaVersion(db)
  const pending = migrations.filter((m) => m.version > current).sort((a, b) => a.version - b.version)

  for (const migration of pending) {
    db.exec('BEGIN IMMEDIATE')
    try {
      migration.up(db)
      db.prepare(
        `INSERT INTO schema_meta(key, value) VALUES('schema_version', ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value`
      ).run(String(migration.version))
      db.exec('COMMIT')
    } catch (err) {
      db.exec('ROLLBACK')
      throw err
    }
  }

  if (getCurrentSchemaVersion(db) < STUDIO_SCHEMA_VERSION) {
    throw new Error(`Migration incomplete: at ${getCurrentSchemaVersion(db)}, need ${STUDIO_SCHEMA_VERSION}`)
  }
}
