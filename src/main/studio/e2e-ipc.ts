import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ipcMain, BrowserWindow } from 'electron'
import { randomUUID } from 'node:crypto'

type E2eFixtures = {
  status: Record<string, unknown>
  settings: Record<string, string>
  clients: Array<Record<string, unknown>>
  projects: Array<Record<string, unknown>>
  todayPayload: unknown
  searchByQuery: Record<string, unknown[]>
  invoices: Array<Record<string, unknown>>
  financeSummary: unknown
  killSwitch: { active: boolean }
  activeTimer: unknown
  retainerBurnRows: unknown[]
}

function ok<T>(data: T) {
  return { ok: true as const, data }
}

function fail(error: unknown, code?: string) {
  return {
    ok: false as const,
    error: error instanceof Error ? error.message : String(error),
    code,
  }
}

function loadFixtures(): E2eFixtures {
  const fixturePath =
    process.env.OWSSO_E2E_FIXTURES ?? join(process.cwd(), '.playwright', 'fixtures.json')
  return JSON.parse(readFileSync(fixturePath, 'utf-8')) as E2eFixtures
}

function filterDemo<T extends { is_demo?: boolean }>(rows: T[], includeDemo?: boolean): T[] {
  if (includeDemo !== false) return rows
  return rows.filter((row) => !row.is_demo)
}

export function registerStudioE2eIpc(): void {
  let fixtures: E2eFixtures
  try {
    fixtures = loadFixtures()
  } catch (err) {
    console.error('Failed to load Playwright fixtures:', err)
    throw err
  }
  let settings = { ...fixtures.settings }
  let clients = [...fixtures.clients]
  let projects = [...fixtures.projects]
  let invoices = [...fixtures.invoices]

  const emitStudioChanged = () => {
    for (const bw of BrowserWindow.getAllWindows()) {
      bw.webContents.send('studio:changed')
    }
  }

  ipcMain.handle('studio:getStatus', async () => ok(fixtures.status))

  ipcMain.handle('studio:settings:get', async (_e, args: { keys?: string[] } = {}) => {
    if (!args.keys?.length) return ok(settings)
    const slice: Record<string, string> = {}
    for (const key of args.keys) {
      if (key in settings) slice[key] = settings[key]!
    }
    return ok(slice)
  })

  ipcMain.handle('studio:settings:set', async (_e, args: { patch: Record<string, string> }) => {
    settings = { ...settings, ...args.patch }
    emitStudioChanged()
    return ok(settings)
  })

  ipcMain.handle('studio:clients:list', async (_e, args: { lifecycleStage?: string; includeDemo?: boolean } = {}) => {
    let rows = filterDemo(clients, args.includeDemo)
    if (args.lifecycleStage) {
      rows = rows.filter((c) => c.lifecycle_stage === args.lifecycleStage)
    }
    return ok(rows)
  })

  ipcMain.handle('studio:clients:get', async (_e, args: { id: string }) => {
    const row = clients.find((c) => c.id === args.id)
    if (!row) return fail('Client not found', 'STUDIO_NOT_FOUND')
    return ok(row)
  })

  ipcMain.handle('studio:clients:create', async (_e, args: Record<string, unknown>) => {
    const now = new Date().toISOString()
    const row = {
      id: randomUUID(),
      slug: String(args.slug ?? args.name ?? 'client').toLowerCase().replace(/\s+/g, '-'),
      name: String(args.name ?? 'New client'),
      name_ar: (args.name_ar as string | null | undefined) ?? null,
      lifecycle_stage: String(args.lifecycle_stage ?? 'lead'),
      tax_rate: (args.tax_rate as number | null | undefined) ?? null,
      currency: String(args.currency ?? 'USD'),
      is_demo: false,
      email: (args.email as string | null | undefined) ?? null,
      phone: (args.phone as string | null | undefined) ?? null,
      notes: (args.notes as string | null | undefined) ?? null,
      created_at: now,
      updated_at: now,
    }
    clients = [...clients, row]
    emitStudioChanged()
    return ok(row)
  })

  ipcMain.handle('studio:projects:list', async (_e, args: { clientId?: string; includeDemo?: boolean; status?: string } = {}) => {
    let rows = filterDemo(projects, args.includeDemo)
    if (args.clientId) rows = rows.filter((p) => p.client_id === args.clientId)
    if (args.status) rows = rows.filter((p) => p.status === args.status)
    return ok(rows)
  })

  ipcMain.handle('studio:projects:get', async (_e, args: { id: string }) => {
    const row = projects.find((p) => p.id === args.id)
    if (!row) return fail('Project not found', 'STUDIO_NOT_FOUND')
    return ok(row)
  })

  ipcMain.handle('studio:today:getPayload', async () => ok(fixtures.todayPayload))

  ipcMain.handle('studio:search:query', async (_e, args: { q: string; limit?: number; includeDemo?: boolean }) => {
    const preset = fixtures.searchByQuery[args.q]
    if (preset) return ok(preset)
    const q = args.q.trim().toLowerCase()
    if (!q) return ok([])
    const results = [
      ...filterDemo(clients, args.includeDemo)
        .filter((c) => String(c.name).toLowerCase().includes(q))
        .map((c) => ({ kind: 'client' as const, id: String(c.id), label: String(c.name), subtitle: String(c.lifecycle_stage) })),
      ...filterDemo(projects, args.includeDemo)
        .filter((p) => String(p.name).toLowerCase().includes(q))
        .map((p) => ({ kind: 'project' as const, id: String(p.id), label: String(p.name), subtitle: String(p.status) })),
    ]
    return ok(results.slice(0, args.limit ?? 20))
  })

  ipcMain.handle('studio:agents:getKillSwitch', async () => ok(fixtures.killSwitch))
  ipcMain.handle('studio:agents:engageKillSwitch', async (_e, args: { active: boolean } = { active: true }) => {
    fixtures.killSwitch.active = args.active
    return ok({ active: args.active })
  })

  ipcMain.handle('studio:timer:getActive', async () => ok(fixtures.activeTimer))
  ipcMain.handle('studio:timer:start', async () => fail('Timer unavailable in e2e fixture mode', 'STUDIO_E2E'))
  ipcMain.handle('studio:timer:stop', async () => ok(null))
  ipcMain.handle('studio:retainers:list', async (_e, args: { clientId?: string; includeDemo?: boolean } = {}) => {
    return ok([])
  })
  ipcMain.handle('studio:retainers:getBurn', async () => ok(null))
  ipcMain.handle('studio:clients:timeline', async () => ok([]))
  ipcMain.handle('studio:clients:timelineMonths', async () => ok([]))

  ipcMain.handle('studio:invoices:list', async (_e, args: { includeDemo?: boolean } = {}) => {
    return ok(filterDemo(invoices, args.includeDemo))
  })

  ipcMain.handle('studio:invoices:get', async (_e, args: { id: string }) => {
    const row = invoices.find((inv) => inv.id === args.id)
    if (!row) return fail('Invoice not found', 'STUDIO_NOT_FOUND')
    return ok(row)
  })

  ipcMain.handle('studio:projects:create', async (_e, args: Record<string, unknown>) => {
    const now = new Date().toISOString()
    const row = {
      id: randomUUID(),
      client_id: (args.client_id as string | null | undefined) ?? null,
      name: String(args.name ?? 'New project'),
      slug: String(args.slug ?? args.name ?? 'project')
        .toLowerCase()
        .replace(/\s+/g, '-'),
      drive_folder: null,
      tracker_path: null,
      service_type: (args.service_type as string | null | undefined) ?? null,
      template_id: (args.template_id as string | null | undefined) ?? null,
      parser_version: (args.parser_version as number | null | undefined) ?? null,
      status: String(args.status ?? 'lead'),
      is_demo: false,
      is_personal: Boolean(args.is_personal),
      folder_missing: false,
      is_sandbox: false,
      created_at: now,
      updated_at: now,
    }
    projects = [...projects, row]
    emitStudioChanged()
    return ok(row)
  })

  ipcMain.handle('studio:invoices:getSendChannel', async () => ok({ channel: 'email' }))

  ipcMain.handle('studio:invoices:approveWithPdf', async (_e, args: { id: string; expected_updated_at: string }) => {
    const idx = invoices.findIndex((inv) => inv.id === args.id)
    if (idx < 0) return fail('Invoice not found', 'STUDIO_NOT_FOUND')
    const current = invoices[idx]!
    if (current.updated_at !== args.expected_updated_at) {
      return fail('Invoice changed since last load', 'STUDIO_CONFLICT')
    }
    const now = new Date().toISOString()
    const updated = {
      ...current,
      status: 'approved',
      approved_at: now,
      updated_at: now,
    }
    invoices = [...invoices.slice(0, idx), updated, ...invoices.slice(idx + 1)]
    emitStudioChanged()
    return ok({ invoice: updated, pdfPath: 'e2e-fixture-mode/invoice.pdf' })
  })

  ipcMain.handle('studio:invoices:transition', async (_e, args: { id: string; expected_updated_at: string; to: string; rejection_reason?: string }) => {
    const idx = invoices.findIndex((inv) => inv.id === args.id)
    if (idx < 0) return fail('Invoice not found', 'STUDIO_NOT_FOUND')
    const current = invoices[idx]!
    if (current.updated_at !== args.expected_updated_at) {
      return fail('Invoice changed since last load', 'STUDIO_CONFLICT')
    }
    const updated = {
      ...current,
      status: args.to,
      rejection_reason: args.rejection_reason ?? current.rejection_reason ?? null,
      updated_at: new Date().toISOString(),
    }
    invoices = [...invoices.slice(0, idx), updated, ...invoices.slice(idx + 1)]
    emitStudioChanged()
    return ok(updated)
  })

  ipcMain.handle('studio:finance:getSummary', async () => ok(fixtures.financeSummary))

  ipcMain.handle('studio:finance:getSettings', async () => {
    const fx = fixtures.financeSummary as { fx?: Record<string, string | null> }
    return ok(fx.fx ?? {})
  })

  ipcMain.handle('studio:projectsRoot:get', async () => ok({ valid: true, path: fixtures.status.projectsRoot }))
  ipcMain.handle('studio:projectsRoot:set', async (_e, args: { path: string }) => ok({ valid: true, path: args.path }))
  ipcMain.handle('studio:projectsRoot:choose', async () => ok({ canceled: true, status: { valid: true, path: fixtures.status.projectsRoot } }))

  ipcMain.handle('studio:diagnostics:export', async () => ok({ path: 'e2e-fixture-mode' }))
  ipcMain.handle('studio:backup:create', async () => ok({ path: 'e2e-fixture-mode' }))
  ipcMain.handle('studio:backup:list', async () => ok([]))
  ipcMain.handle('studio:backup:restore', async () => ok({ restored: true }))
}
