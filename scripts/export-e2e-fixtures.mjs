import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { buildTodayPayload, searchStudio } from '../packages/studio-data/dist/index.js'

function mapClient(row) {
  return {
    ...row,
    is_demo: row.is_demo === 1,
    email: row.email ?? null,
    phone: row.phone ?? null,
    notes: row.notes ?? null,
    name_ar: row.name_ar ?? null,
    tax_rate: row.tax_rate ?? null,
  }
}

function mapProject(row) {
  return {
    ...row,
    is_demo: row.is_demo === 1,
    is_personal: row.is_personal === 1,
    folder_missing: row.folder_missing === 1,
    is_sandbox: row.slug === 'sandbox',
    drive_folder: row.drive_folder ?? null,
    tracker_path: row.tracker_path ?? null,
    service_type: row.service_type ?? null,
    template_id: row.template_id ?? null,
    parser_version: row.parser_version ?? null,
  }
}

function mapInvoice(row) {
  let lines = []
  try {
    lines = JSON.parse(row.lines_json || '[]')
    if (!Array.isArray(lines)) lines = []
  } catch {
    lines = []
  }

  return {
    id: row.id,
    client_id: row.client_id,
    client_name: row.client_name ?? null,
    project_id: row.project_id,
    number: row.number,
    status: row.status,
    created_by: row.created_by,
    currency: row.currency,
    tax_rate: row.tax_rate ?? null,
    lines,
    subtotal: row.subtotal ?? row.total,
    tax_total: row.tax_total ?? 0,
    total: row.total,
    notes: row.notes ?? null,
    rejection_reason: row.rejection_reason ?? null,
    correction_of: row.correction_of ?? null,
    is_demo: row.is_demo === 1,
    issued_at: row.issued_at ?? null,
    sent_at: row.sent_at ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

export function exportE2eFixtures(db, { projectsRoot, dbPath }) {
  const clients = db.prepare('SELECT * FROM clients ORDER BY name').all().map(mapClient)
  const projects = db.prepare('SELECT * FROM projects ORDER BY name').all().map(mapProject)
  const invoices = db
    .prepare(
      `SELECT i.*, c.name AS client_name
       FROM invoices i
       LEFT JOIN clients c ON c.id = i.client_id
       ORDER BY i.created_at DESC`,
    )
    .all()
    .map(mapInvoice)

  const settingsRows = db
    .prepare(`SELECT key, value FROM settings`)
    .all()
  const settings = Object.fromEntries(settingsRows.map((row) => [row.key, row.value]))

  if (!settings.show_demo_data) settings.show_demo_data = 'true'

  const demoCount = db.prepare('SELECT COUNT(*) AS c FROM projects WHERE is_demo = 1').get().c

  return {
    status: {
      schemaVersion: 5,
      dbPath,
      projectsRootValid: true,
      projectsRoot,
      demoCount,
    },
    settings,
    clients,
    projects,
    todayPayload: buildTodayPayload(db, { includeDemo: true }),
    searchByQuery: {
      Helio: searchStudio(db, { q: 'Helio', limit: 10, includeDemo: true }),
    },
    invoices,
    financeSummary: {
      ledgerTotalsByCurrency: { USD: 0, EGP: 0 },
      invoiceTotalsByCurrency: { USD: invoices.reduce((sum, inv) => sum + inv.total, 0) },
      fx: {
        legal_entity_name: settings.legal_entity_name ?? null,
        legal_entity_trn: settings.legal_entity_trn ?? null,
        tax_preset_standard: settings.tax_preset_standard ?? null,
        tax_preset_exempt: settings.tax_preset_exempt ?? null,
        fx_usd_egp: settings.fx_usd_egp ?? null,
        fx_usd_egp_updated_at: settings.fx_usd_egp_updated_at ?? null,
        staleness: 'fresh',
        rate: settings.fx_usd_egp ? Number(settings.fx_usd_egp) : null,
      },
    },
    killSwitch: { active: false },
    activeTimer: null,
    retainerBurnRows: [],
  }
}

export function writeE2eFixtures(db, { projectsRoot, dbPath, outputPath }) {
  const fixtures = exportE2eFixtures(db, { projectsRoot, dbPath })
  writeFileSync(outputPath, JSON.stringify(fixtures, null, 2))
  return fixtures
}

export function readE2eFixtures(outputPath) {
  return JSON.parse(readFileSync(outputPath, 'utf-8'))
}
