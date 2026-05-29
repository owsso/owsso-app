import type Database from 'better-sqlite3'
import {
  ClientCreateSchema,
  ClientUpdateSchema,
  LifecycleStageSchema,
  OPEN_PROJECT_STATUSES,
} from '@owsso/studio-types'
import { mapClientRow, type StudioClientRow } from './mappers'
import {
  StudioClientHasProjectsError,
  StudioLockedError,
  StudioNotFoundError,
  StudioValidationError,
  newId,
  nextDuplicateSlug,
  nowIso,
  slugifyName,
} from './utils'

function listClientSlugs(db: Database.Database): Set<string> {
  const rows = db.prepare('SELECT slug FROM clients').all() as Array<{ slug: string }>
  return new Set(rows.map((r) => r.slug))
}

function insertTimelineEvent(
  db: Database.Database,
  args: {
    clientId: string
    eventType: string
    title: string
    body?: string | null
    occurredAt?: string
    isDemo?: boolean
    meta?: Record<string, unknown>
  }
): void {
  db.prepare(
    `INSERT INTO client_timeline_events (
      id, client_id, event_type, title, body, occurred_at, meta_json, is_demo, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    newId(),
    args.clientId,
    args.eventType,
    args.title,
    args.body ?? null,
    args.occurredAt ?? nowIso(),
    args.meta ? JSON.stringify(args.meta) : null,
    args.isDemo ? 1 : 0,
    nowIso()
  )
}

export function createClient(db: Database.Database, raw: unknown) {
  const parsed = ClientCreateSchema.safeParse(raw)
  if (!parsed.success) throw new StudioValidationError(parsed.error.message)

  const now = nowIso()
  const id = newId()
  const taken = listClientSlugs(db)
  const baseSlug = parsed.data.slug?.trim() || slugifyName(parsed.data.name)
  const slug = nextDuplicateSlug(baseSlug, taken)
  const lifecycle = LifecycleStageSchema.parse(parsed.data.lifecycle_stage ?? 'lead')

  db.prepare(
    `INSERT INTO clients (
      id, slug, name, name_ar, lifecycle_stage, tax_rate, currency,
      is_demo, email, phone, notes, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    slug,
    parsed.data.name,
    parsed.data.name_ar ?? null,
    lifecycle,
    parsed.data.tax_rate ?? null,
    parsed.data.currency ?? 'USD',
    parsed.data.is_demo ? 1 : 0,
    parsed.data.email ?? null,
    parsed.data.phone ?? null,
    parsed.data.notes ?? null,
    now,
    now
  )

  insertTimelineEvent(db, {
    clientId: id,
    eventType: 'lifecycle',
    title: `Client created (${lifecycle})`,
    body: parsed.data.name,
    isDemo: parsed.data.is_demo,
    occurredAt: now,
  })

  const row = db.prepare('SELECT * FROM clients WHERE id = ?').get(id) as StudioClientRow
  return mapClientRow(row)
}

export function updateClient(db: Database.Database, raw: unknown) {
  const parsed = ClientUpdateSchema.safeParse(raw)
  if (!parsed.success) throw new StudioValidationError(parsed.error.message)

  const existing = db.prepare('SELECT * FROM clients WHERE id = ?').get(parsed.data.id) as
    | StudioClientRow
    | undefined
  if (!existing) throw new StudioNotFoundError()

  if (existing.updated_at !== parsed.data.expected_updated_at) {
    throw new StudioLockedError()
  }

  const patch = { ...parsed.data.patch }
  if (patch.lifecycle_stage) {
    patch.lifecycle_stage = LifecycleStageSchema.parse(patch.lifecycle_stage)
  }

  const nextSlug = patch.slug
    ? nextDuplicateSlug(
        patch.slug,
        new Set([...listClientSlugs(db)].filter((s) => s !== existing.slug))
      )
    : existing.slug

  const now = nowIso()
  const lifecycleChanged =
    patch.lifecycle_stage && patch.lifecycle_stage !== existing.lifecycle_stage

  db.prepare(
    `UPDATE clients SET
      slug = ?,
      name = ?,
      name_ar = ?,
      lifecycle_stage = ?,
      tax_rate = ?,
      currency = ?,
      email = ?,
      phone = ?,
      notes = ?,
      updated_at = ?
    WHERE id = ?`
  ).run(
    nextSlug,
    patch.name ?? existing.name,
    patch.name_ar !== undefined ? patch.name_ar : existing.name_ar,
    patch.lifecycle_stage ?? existing.lifecycle_stage,
    patch.tax_rate !== undefined ? patch.tax_rate : existing.tax_rate,
    patch.currency ?? existing.currency,
    patch.email !== undefined ? patch.email : existing.email,
    patch.phone !== undefined ? patch.phone : existing.phone,
    patch.notes !== undefined ? patch.notes : existing.notes,
    now,
    parsed.data.id
  )

  if (lifecycleChanged && patch.lifecycle_stage) {
    insertTimelineEvent(db, {
      clientId: parsed.data.id,
      eventType: 'lifecycle',
      title: `Lifecycle → ${patch.lifecycle_stage}`,
      isDemo: existing.is_demo === 1,
      occurredAt: now,
    })
  }

  const row = db.prepare('SELECT * FROM clients WHERE id = ?').get(parsed.data.id) as StudioClientRow
  return mapClientRow(row)
}

export function deleteClient(db: Database.Database, id: string) {
  const existing = db.prepare('SELECT * FROM clients WHERE id = ?').get(id) as StudioClientRow | undefined
  if (!existing) throw new StudioNotFoundError()

  const placeholders = OPEN_PROJECT_STATUSES.map(() => '?').join(',')
  const openCount = (
    db
      .prepare(
        `SELECT COUNT(*) AS c FROM projects WHERE client_id = ? AND status IN (${placeholders})`
      )
      .get(id, ...OPEN_PROJECT_STATUSES) as { c: number }
  ).c

  if (openCount > 0) throw new StudioClientHasProjectsError()

  db.prepare('DELETE FROM client_timeline_events WHERE client_id = ?').run(id)
  db.prepare('DELETE FROM retainers WHERE client_id = ?').run(id)
  db.prepare('UPDATE projects SET client_id = NULL WHERE client_id = ?').run(id)
  const result = db.prepare('DELETE FROM clients WHERE id = ?').run(id)
  return { deleted: result.changes > 0 }
}

export function purgeDemoData(db: Database.Database) {
  db.prepare('DELETE FROM client_timeline_events WHERE is_demo = 1 OR client_id IN (SELECT id FROM clients WHERE is_demo = 1)').run()
  db.prepare('DELETE FROM retainers WHERE is_demo = 1 OR client_id IN (SELECT id FROM clients WHERE is_demo = 1)').run()
  db.prepare('DELETE FROM time_entries WHERE is_demo = 1 OR project_id IN (SELECT id FROM projects WHERE is_demo = 1)').run()
  db.prepare('DELETE FROM ledger_events WHERE is_demo = 1 OR client_id IN (SELECT id FROM clients WHERE is_demo = 1)').run()
  db.prepare('DELETE FROM invoices WHERE is_demo = 1 OR client_id IN (SELECT id FROM clients WHERE is_demo = 1)').run()
  db.prepare('DELETE FROM task_index WHERE project_id IN (SELECT id FROM projects WHERE is_demo = 1)').run()
  db.prepare('DELETE FROM projects WHERE is_demo = 1').run()
  db.prepare('DELETE FROM clients WHERE is_demo = 1').run()
  return { purged: true }
}
