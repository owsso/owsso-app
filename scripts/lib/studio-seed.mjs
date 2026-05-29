import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { homedir } from 'node:os'
import { join } from 'node:path'
import Database from 'better-sqlite3'

export function resolveStudioDbPath(override) {
  if (override) return override
  if (process.env.OWSSO_STUDIO_DB_PATH) return process.env.OWSSO_STUDIO_DB_PATH
  const appData = process.env.APPDATA || join(homedir(), 'AppData', 'Roaming')
  return join(appData, 'Owsso OS', 'data', 'studio.db')
}

export function openStudioDb(dbPath) {
  mkdirSync(join(dbPath, '..'), { recursive: true })
  const db = new Database(dbPath)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  return db
}

export function runMigrations(db) {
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
  `)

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

  db.prepare(
    `INSERT INTO schema_meta(key, value) VALUES('schema_version', '5')
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  ).run()

  const invoiceExtras = [
    'ALTER TABLE invoices ADD COLUMN subtotal REAL NOT NULL DEFAULT 0',
    'ALTER TABLE invoices ADD COLUMN tax_total REAL NOT NULL DEFAULT 0',
    'ALTER TABLE invoices ADD COLUMN tax_rate REAL',
    "ALTER TABLE invoices ADD COLUMN lines_json TEXT NOT NULL DEFAULT '[]'",
    'ALTER TABLE invoices ADD COLUMN notes TEXT',
    'ALTER TABLE invoices ADD COLUMN rejection_reason TEXT',
    'ALTER TABLE invoices ADD COLUMN correction_of TEXT REFERENCES invoices(id)',
    'ALTER TABLE invoices ADD COLUMN issued_at TEXT',
  ]
  for (const ddl of invoiceExtras) {
    try {
      db.exec(ddl)
    } catch {
      /* column may exist */
    }
  }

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
}

export function seedScaleLoadData(db, { scale = 1 } = {}) {
  if (scale < 10) return { tasks: 0, timeEntries: 0, ledgerEvents: 0 }

  const now = new Date().toISOString()
  const projects = db.prepare(`SELECT id, name FROM projects WHERE is_demo = 1`).all()
  const clients = db.prepare(`SELECT id FROM clients WHERE is_demo = 1`).all()

  db.prepare(`DELETE FROM task_index WHERE project_id IN (SELECT id FROM projects WHERE is_demo = 1)`).run()
  db.prepare(`DELETE FROM time_entries WHERE is_demo = 1`).run()
  db.prepare(`DELETE FROM ledger_events WHERE is_demo = 1`).run()

  const insertTask = db.prepare(`
    INSERT INTO task_index (
      project_id, task_id, milestone_id, label, status, due_date, pinned, updated_at
    ) VALUES (?, ?, 'm-scale', ?, ?, ?, ?, ?)
  `)

  const targetTasks = Math.min(1000, projects.length * 2)
  let tasks = 0
  for (const project of projects) {
    for (let i = 0; i < 2 && tasks < targetTasks; i++) {
      insertTask.run(
        project.id,
        `${project.id.slice(0, 8)}-scale-${i}`,
        `${project.name}: scale task ${i + 1}`,
        i === 0 ? 'todo' : 'in_progress',
        now,
        i === 0 ? 1 : 0,
        now,
      )
      tasks++
    }
    if (tasks >= targetTasks) break
  }

  const insertTime = db.prepare(`
    INSERT INTO time_entries (
      id, project_id, task_id, client_id, started_at, ended_at, duration_minutes,
      billable, source, notes, is_demo, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, 'timer', NULL, 1, ?)
  `)

  let timeEntries = 0
  const targetTimeEntries = Math.min(3000, projects.length * 6)
  for (const project of projects) {
    const clientId = db.prepare(`SELECT client_id FROM projects WHERE id = ?`).get(project.id)?.client_id
    for (let i = 0; i < 6 && timeEntries < targetTimeEntries; i++) {
      insertTime.run(
        randomUUID(),
        project.id,
        `${project.id.slice(0, 8)}-scale-${i % 2}`,
        clientId ?? null,
        now,
        now,
        30 + i,
        now,
      )
      timeEntries++
    }
    if (timeEntries >= targetTimeEntries) break
  }

  const insertLedger = db.prepare(`
    INSERT INTO ledger_events (
      id, event_type, client_id, invoice_id, project_id, amount, currency,
      metadata_json, correction_of, is_demo, created_at
    ) VALUES (?, 'invoice_sent', ?, NULL, ?, ?, 'USD', NULL, NULL, 1, ?)
  `)

  let ledgerEvents = 0
  const targetLedger = Math.min(2000, clients.length * 40)
  for (const client of clients) {
    for (let i = 0; i < 40 && ledgerEvents < targetLedger; i++) {
      insertLedger.run(randomUUID(), client.id, projects[ledgerEvents % projects.length]?.id ?? null, 100 + i, now)
      ledgerEvents++
    }
    if (ledgerEvents >= targetLedger) break
  }

  return { tasks, timeEntries, ledgerEvents }
}

export function seedTodayDemoData(db) {
  const now = new Date().toISOString()
  const taskCount = db.prepare('SELECT COUNT(*) AS c FROM task_index').get().c
  if (taskCount > 0) return

  const projects = db
    .prepare(`SELECT id, name FROM projects WHERE is_demo = 1 AND status IN ('active', 'today_pinned', 'lead')`)
    .all()

  const insertTask = db.prepare(`
    INSERT INTO task_index (
      project_id, task_id, milestone_id, label, status, due_date, pinned, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `)

  const day = 86400000
  const templates = [
    { suffix: 'focus-1', label: 'Review brand tokens', status: 'in_progress', dueOffset: 0, pinned: 1 },
    { suffix: 'focus-2', label: 'Ship homepage polish', status: 'todo', dueOffset: 1, pinned: 1 },
    { suffix: 'focus-3', label: 'Client sign-off deck', status: 'todo', dueOffset: 2, pinned: 0 },
    { suffix: 'blocked-1', label: 'Waiting on Drive sync', status: 'blocked', dueOffset: 3, pinned: 0 },
    { suffix: 'agent-1', label: 'Agent: regenerate tracker index', status: 'in_progress', dueOffset: 4, pinned: 0 },
  ]

  for (const project of projects.slice(0, 6)) {
    for (const t of templates) {
      insertTask.run(
        project.id,
        `${project.id.slice(0, 8)}-${t.suffix}`,
        'm-demo',
        `${project.name}: ${t.label}`,
        t.status,
        new Date(Date.now() + t.dueOffset * day).toISOString(),
        t.pinned,
        now
      )
    }
  }

  const invoiceCount = db.prepare('SELECT COUNT(*) AS c FROM invoices WHERE is_demo = 1').get().c
  if (invoiceCount > 0) return

  const clients = db.prepare('SELECT id FROM clients WHERE is_demo = 1 LIMIT 6').all()
  const insertInvoice = db.prepare(`
    INSERT INTO invoices (
      id, client_id, project_id, number, status, created_by, currency, total,
      is_demo, approved_at, sent_at, created_at, updated_at
    ) VALUES (?, ?, NULL, ?, ?, ?, 'USD', ?, 1, ?, NULL, ?, ?)
  `)

  clients.forEach((client, idx) => {
    insertInvoice.run(
      randomUUID(),
      client.id,
      `INV-DEMO-${String(idx + 1).padStart(3, '0')}`,
      'approved',
      'human',
      2500 + idx * 500,
      now,
      now,
      now
    )
    if (idx < 3) {
      insertInvoice.run(
        randomUUID(),
        client.id,
        `INV-DRAFT-${String(idx + 1).padStart(3, '0')}`,
        'draft',
        'agent',
        1800 + idx * 200,
        null,
        now,
        now
      )
    }
  })
}

export function loadSeedFixture() {
  const fixturePath = new URL('../../fixtures/studio-demo-seed.json', import.meta.url)
  return JSON.parse(readFileSync(fixturePath, 'utf-8'))
}

export function wipeDemoRows(db) {
  db.exec('BEGIN IMMEDIATE')
  try {
    db.prepare('DELETE FROM client_timeline_events WHERE is_demo = 1 OR client_id IN (SELECT id FROM clients WHERE is_demo = 1)').run()
    db.prepare('DELETE FROM retainers WHERE is_demo = 1 OR client_id IN (SELECT id FROM clients WHERE is_demo = 1)').run()
    db.prepare('DELETE FROM time_entries WHERE is_demo = 1 OR project_id IN (SELECT id FROM projects WHERE is_demo = 1)').run()
    db.prepare('DELETE FROM ledger_events WHERE is_demo = 1 OR client_id IN (SELECT id FROM clients WHERE is_demo = 1)').run()
    db.prepare('DELETE FROM invoices WHERE is_demo = 1 OR client_id IN (SELECT id FROM clients WHERE is_demo = 1)').run()
    db.prepare('DELETE FROM task_index WHERE project_id IN (SELECT id FROM projects WHERE is_demo = 1)').run()
    db.prepare('DELETE FROM projects WHERE is_demo = 1').run()
    db.prepare('DELETE FROM clients WHERE is_demo = 1').run()
    db.exec('COMMIT')
  } catch (err) {
    db.exec('ROLLBACK')
    throw err
  }
}

export function seedStudioDb(db, { scale = 1, projectsRoot = null } = {}) {
  const fixture = loadSeedFixture()
  const now = new Date().toISOString()
  const root = projectsRoot || process.env.OWSSO_PROJECTS_ROOT || ''

  wipeDemoRows(db)

  const insertClient = db.prepare(`
    INSERT INTO clients (
      id, slug, name, name_ar, lifecycle_stage, tax_rate, currency,
      is_demo, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `)

  const insertProject = db.prepare(`
    INSERT INTO projects (
      id, client_id, name, slug, drive_folder, tracker_path,
      service_type, template_id, parser_version, status,
      is_demo, is_personal, folder_missing, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)
  `)

  db.exec('BEGIN IMMEDIATE')
  try {
    for (const client of fixture.clients) {
      insertClient.run(
        client.id,
        client.slug,
        client.name,
        client.name_ar ?? null,
        client.lifecycle_stage,
        client.tax_rate ?? null,
        client.currency,
        now,
        now
      )
    }

    let projects = [...fixture.projects]
    if (scale > 1) {
      const extras = []
      for (let i = 0; i < scale - 1; i++) {
        for (const p of fixture.projects) {
          extras.push({
            ...p,
            id: randomUUID(),
            slug: `${p.slug}-scale-${i}`,
            name: `${p.name} (${i + 2})`,
          })
        }
      }
      projects = projects.concat(extras)
    }

    for (const project of projects) {
      const driveFolder = project.drive_folder
      const absFolder = root ? join(root, driveFolder) : null
      const folderMissing = project.virtual || !absFolder || !existsSync(absFolder) ? 1 : 0
      insertProject.run(
        project.id,
        project.client_id,
        project.name,
        project.slug,
        driveFolder,
        project.tracker_path,
        project.service_type,
        project.template_id,
        project.parser_version,
        project.status,
        project.is_personal ? 1 : 0,
        folderMissing,
        now,
        now
      )
    }

    db.prepare(
      `INSERT INTO settings(key, value) VALUES('seeded_at', ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`
    ).run(now)

    db.exec('COMMIT')
    seedTodayDemoData(db)
    const scaleLoad = seedScaleLoadData(db, { scale })
    return { clients: fixture.clients.length, projects: projects.length, ...scaleLoad }
  } catch (err) {
    db.exec('ROLLBACK')
    throw err
  }
}

export function seedCompliance(db) {
  const now = new Date().toISOString()
  const patch = {
    legal_entity_name: 'Owsso Studio LLC',
    legal_entity_trn: '***-***-***',
    tax_preset_standard: '0.14',
    tax_preset_exempt: '0',
    fx_usd_egp: '48.50',
    fx_usd_egp_updated_at: now,
    show_demo_data: 'true',
    font_family: 'inter',
  }

  const stmt = db.prepare(
    `INSERT INTO settings(key, value) VALUES(?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  )

  db.exec('BEGIN IMMEDIATE')
  try {
    for (const [key, value] of Object.entries(patch)) {
      stmt.run(key, value)
    }
    db.exec('COMMIT')
  } catch (err) {
    db.exec('ROLLBACK')
    throw err
  }
}
