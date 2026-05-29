import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { app } from 'electron'
import type Database from 'better-sqlite3'
import { seedDemoRetainersAndTimeline } from './retainers-service'
import { seedDemoTaskIndex, seedDemoInvoices } from './today-seed'
import { studioWriteQueue } from './write-queue'
import { runStudioMigrations } from './migrations'
import { openStudioDatabase } from './database'

interface SeedClient {
  id: string
  slug: string
  name: string
  name_ar?: string
  lifecycle_stage: string
  tax_rate?: number | null
  currency: string
}

interface SeedProject {
  id: string
  client_id: string
  name: string
  slug: string
  drive_folder: string
  tracker_path: string
  service_type: string
  template_id: string
  parser_version: number
  status: string
  is_personal: boolean
  virtual?: boolean
}

interface SeedFixture {
  clients: SeedClient[]
  projects: SeedProject[]
}

function resolveFixturePath(): string {
  const candidates = [
    join(app.getAppPath(), 'fixtures', 'studio-demo-seed.json'),
    join(process.cwd(), 'fixtures', 'studio-demo-seed.json'),
  ]
  const found = candidates.find((p) => existsSync(p))
  if (!found) {
    throw new Error('studio-demo-seed.json fixture not found')
  }
  return found
}

function loadFixture(): SeedFixture {
  return JSON.parse(readFileSync(resolveFixturePath(), 'utf-8')) as SeedFixture
}

function wipeDemoRows(db: Database.Database): void {
  db.prepare('DELETE FROM task_index WHERE project_id IN (SELECT id FROM projects WHERE is_demo = 1)').run()
  db.prepare('DELETE FROM projects WHERE is_demo = 1').run()
  db.prepare('DELETE FROM clients WHERE is_demo = 1').run()
}

function seedComplianceSettings(db: Database.Database): void {
  const now = new Date().toISOString()
  const patch: Record<string, string> = {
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
  for (const [key, value] of Object.entries(patch)) {
    stmt.run(key, value)
  }
}

export async function ensureStudioDemoSeed(
  projectsRoot: string | null,
  options: { force?: boolean } = {}
): Promise<{ seeded: boolean; count: number }> {
  const db = openStudioDatabase()
  runStudioMigrations(db)

  const row = db.prepare('SELECT COUNT(*) AS c FROM clients WHERE is_demo = 1').get() as { c: number }
  if (row.c > 0 && !options.force) {
    return { seeded: false, count: row.c }
  }

  await studioWriteQueue(() => {
    const fixture = loadFixture()
    const now = new Date().toISOString()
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

    for (const project of fixture.projects) {
      const absFolder = projectsRoot ? join(projectsRoot, project.drive_folder) : null
      const folderMissing = project.virtual || !absFolder || !existsSync(absFolder) ? 1 : 0
      insertProject.run(
        project.id,
        project.client_id,
        project.name,
        project.slug,
        project.drive_folder,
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

    seedComplianceSettings(db)
    seedDemoRetainersAndTimeline(db, now)
    seedDemoTaskIndex(db, now)
    seedDemoInvoices(db, now)
    db.prepare(
      `INSERT INTO settings(key, value) VALUES('seeded_at', ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`
    ).run(now)
  })

  return { seeded: true, count: loadFixture().clients.length }
}
