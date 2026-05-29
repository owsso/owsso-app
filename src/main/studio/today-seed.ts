import type Database from 'better-sqlite3'
import { newId, nowIso } from './utils'

export function seedDemoTaskIndex(db: Database.Database, now: string): void {
  const count = (db.prepare('SELECT COUNT(*) AS c FROM task_index').get() as { c: number }).c
  if (count > 0) return

  const projects = db
    .prepare(`SELECT id, name FROM projects WHERE is_demo = 1 AND status IN ('active', 'today_pinned', 'lead')`)
    .all() as Array<{ id: string; name: string }>

  const insert = db.prepare(`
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
      insert.run(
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
}

export function seedDemoInvoices(db: Database.Database, now: string): void {
  const count = (db.prepare('SELECT COUNT(*) AS c FROM invoices WHERE is_demo = 1').get() as { c: number }).c
  if (count > 0) return

  const clients = db.prepare('SELECT id, name FROM clients WHERE is_demo = 1 LIMIT 6').all() as Array<{
    id: string
    name: string
  }>

  const insert = db.prepare(`
    INSERT INTO invoices (
      id, client_id, project_id, number, status, created_by, currency,
      subtotal, tax_total, total, tax_rate, lines_json,
      is_demo, approved_at, sent_at, created_at, updated_at
    ) VALUES (?, ?, NULL, ?, ?, ?, 'USD', ?, 0, ?, NULL, ?, 1, ?, NULL, ?, ?)
  `)

  const demoLine = JSON.stringify([{ id: newId(), description: 'Demo services', quantity: 1, unit_price: 2500, currency: 'USD' }])

  clients.forEach((client, idx) => {
    const total = 2500 + idx * 500
    insert.run(
      newId(),
      client.id,
      `INV-DEMO-${String(idx + 1).padStart(3, '0')}`,
      'approved',
      'human',
      total,
      total,
      demoLine,
      now,
      now,
      now
    )
    if (idx < 3) {
      const draftTotal = 1800 + idx * 200
      insert.run(
        newId(),
        client.id,
        `INV-DRAFT-${String(idx + 1).padStart(3, '0')}`,
        'draft',
        'agent',
        draftTotal,
        draftTotal,
        demoLine,
        null,
        now,
        now
      )
    }
  })
}
