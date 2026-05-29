import { contextBridge, ipcRenderer, webFrame } from 'electron'
import type { WorkspaceStatus } from '../main/workspace'
import type { FetchGtmMetricsResult } from '../main/gtm-metrics'

contextBridge.exposeInMainWorld('api', {
  platform: process.platform,

  // Tracker file operations
  tracker: {
    read: (): Promise<string | null> => ipcRenderer.invoke('tracker:read'),
    write: (json: string): Promise<{ success: boolean; error?: string }> =>
      ipcRenderer.invoke('tracker:write', json),
    getPath: (): Promise<string | null> => ipcRenderer.invoke('tracker:path'),
    getFileInfo: (): Promise<{
      exists: boolean
      size: number
      lastModified: string | null
      watcherActive: boolean
    }> => ipcRenderer.invoke('tracker:fileInfo'),

    // Listen for external file changes
    onUpdated: (callback: (json: string) => void): (() => void) => {
      const handler = (_event: Electron.IpcRendererEvent, json: string) => callback(json)
      ipcRenderer.on('tracker:updated', handler)
      return () => ipcRenderer.removeListener('tracker:updated', handler)
    },
    previewRegenerate: (): Promise<{
      success: boolean
      preview?: {
        parserVersion: 1 | 2
        templateId: string | null
        before: unknown
        after: unknown
        diff: import('@owsso/studio-data').TrackerDiffEntry[]
        hasChanges: boolean
      }
      error?: string
    }> => ipcRenderer.invoke('tracker:previewRegenerate'),
    commitRegenerate: (
      afterJson: string,
    ): Promise<{ success: boolean; state?: unknown; error?: string }> =>
      ipcRenderer.invoke('tracker:commitRegenerate', afterJson),
  },

  workspace: {
    getStatus: (): Promise<WorkspaceStatus> => ipcRenderer.invoke('workspace:getStatus'),
    chooseProjectFolder: (): Promise<{ canceled: boolean; status: WorkspaceStatus }> =>
      ipcRenderer.invoke('workspace:chooseProjectFolder'),
    createStarterRoadmap: (): Promise<{ created: string[]; status: WorkspaceStatus }> =>
      ipcRenderer.invoke('workspace:createStarterRoadmap'),
    importRoadmap: (): Promise<{ canceled: boolean; imported?: string; status: WorkspaceStatus }> =>
      ipcRenderer.invoke('workspace:importRoadmap'),
    generateTracker: (): Promise<{
      state: unknown
      counts: { milestones: number; subtasks: number; categories: number; checklistItems: number }
      status: WorkspaceStatus
    }> => ipcRenderer.invoke('workspace:generateTracker'),
  },

  owsso: {
    listProjects: (): Promise<Array<{
      id: string
      name: string
      path: string
      category: string
      hasRoadmap: boolean
      hasTracker: boolean
    }>> => ipcRenderer.invoke('owsso:listProjects'),
    switchProject: (projectPath: string): Promise<WorkspaceStatus> =>
      ipcRenderer.invoke('owsso:switchProject', projectPath),
  },

  // Git operations
  git: {
    commitAndPush: (): Promise<
      | { status: 'success'; message: string; branch: string; filesChanged: number }
      | { status: 'nothing' }
      | { status: 'error'; error: string }
    > => ipcRenderer.invoke('git:commit-and-push'),
  },

  // gtm-web-022: Bearer-gated funnel metrics fetch from the Burnish app.
  // Key + URL come from main-process .env (gitignored) — never exposed to
  // the renderer / public source tree.
  gtm: {
    fetchMetrics: (): Promise<FetchGtmMetricsResult> =>
      ipcRenderer.invoke('gtm:fetch-metrics'),
  },

  appearance: {
    syncWindowBg: (color: string): Promise<void> =>
      ipcRenderer.invoke('appearance:syncWindowBg', color),
  },

  studio: {
    getStatus: (): Promise<{ ok: boolean; data?: unknown; error?: string; code?: string }> =>
      ipcRenderer.invoke('studio:getStatus'),
    listClients: (args?: { lifecycleStage?: string; includeDemo?: boolean }) =>
      ipcRenderer.invoke('studio:clients:list', args ?? {}),
    getClient: (id: string) => ipcRenderer.invoke('studio:clients:get', { id }),
    listProjects: (args?: { clientId?: string; includeDemo?: boolean; status?: string }) =>
      ipcRenderer.invoke('studio:projects:list', args ?? {}),
    getProject: (id: string) => ipcRenderer.invoke('studio:projects:get', { id }),
    getSettings: (keys?: string[]) => ipcRenderer.invoke('studio:settings:get', { keys }),
    setSettings: (patch: Record<string, string>) => ipcRenderer.invoke('studio:settings:set', { patch }),
    exportDiagnostics: (args?: { verbosePii?: boolean }) =>
      ipcRenderer.invoke('studio:diagnostics:export', args ?? {}),
    getProjectsRoot: () => ipcRenderer.invoke('studio:projectsRoot:get'),
    chooseProjectsRoot: () => ipcRenderer.invoke('studio:projectsRoot:choose'),
    setProjectsRoot: (path: string) => ipcRenderer.invoke('studio:projectsRoot:set', { path }),
    createClient: (payload: unknown) => ipcRenderer.invoke('studio:clients:create', payload),
    updateClient: (payload: unknown) => ipcRenderer.invoke('studio:clients:update', payload),
    deleteClient: (id: string) => ipcRenderer.invoke('studio:clients:delete', { id }),
    purgeDemoData: () => ipcRenderer.invoke('studio:clients:purgeDemo'),
    listClientTimeline: (args: {
      clientId: string
      types?: string[]
      includeDemo?: boolean
      month?: string
      limit?: number
      offset?: number
    }) => ipcRenderer.invoke('studio:clients:timeline', args),
    listTimelineMonths: (clientId: string, includeDemo?: boolean) =>
      ipcRenderer.invoke('studio:clients:timelineMonths', { clientId, includeDemo }),
    createProject: (payload: unknown) => ipcRenderer.invoke('studio:projects:create', payload),
    updateProject: (payload: unknown) => ipcRenderer.invoke('studio:projects:update', payload),
    deleteProject: (id: string) => ipcRenderer.invoke('studio:projects:delete', { id }),
    refreshProjectFolder: (id: string) => ipcRenderer.invoke('studio:projects:refreshFolder', { id }),
    listRetainers: (args?: { clientId?: string; includeDemo?: boolean }) =>
      ipcRenderer.invoke('studio:retainers:list', args ?? {}),
    createRetainer: (payload: unknown) => ipcRenderer.invoke('studio:retainers:create', payload),
    getTodayPayload: (args?: { includeDemo?: boolean }) =>
      ipcRenderer.invoke('studio:today:getPayload', args ?? {}),
    searchQuery: (args: { q: string; limit?: number; includeDemo?: boolean }) =>
      ipcRenderer.invoke('studio:search:query', args),
    getContextForProject: (projectId: string) =>
      ipcRenderer.invoke('studio:context:getForProject', { projectId }),
    getKillSwitch: () => ipcRenderer.invoke('studio:agents:getKillSwitch'),
    engageKillSwitch: (args?: { active?: boolean }) =>
      ipcRenderer.invoke('studio:agents:engageKillSwitch', args ?? { active: true }),
    listTimeEntries: (args?: { projectId?: string; taskId?: string; includeDemo?: boolean; limit?: number }) =>
      ipcRenderer.invoke('studio:timeEntries:list', args ?? {}),
    createTimeEntry: (payload: unknown) => ipcRenderer.invoke('studio:timeEntries:create', payload),
    getActiveTimer: () => ipcRenderer.invoke('studio:timer:getActive'),
    startTimer: (args: { projectId: string; taskId?: string | null; billable?: boolean }) =>
      ipcRenderer.invoke('studio:timer:start', args),
    stopTimer: () => ipcRenderer.invoke('studio:timer:stop'),
    getRetainerBurn: (id: string, includeDemo?: boolean) =>
      ipcRenderer.invoke('studio:retainers:getBurn', { id, includeDemo }),
    approveInvoiceWithPdf: (args: { id: string; expected_updated_at: string }) =>
      ipcRenderer.invoke('studio:invoices:approveWithPdf', args),
    sendInvoice: (args: {
      invoiceId: string
      expected_updated_at: string
      channel?: 'email' | 'whatsapp' | null
    }) => ipcRenderer.invoke('studio:invoices:send', args),
    markInvoicePaid: (args: { id: string; expected_updated_at: string }) =>
      ipcRenderer.invoke('studio:invoices:markPaid', args),
    getSendChannel: (clientId: string) => ipcRenderer.invoke('studio:invoices:getSendChannel', { clientId }),
    exportSnapshot: (args?: { verbosePii?: boolean }) => ipcRenderer.invoke('studio:export:snapshot', args ?? {}),
    listInvoices: (args?: {
      status?: string
      createdBy?: string
      clientId?: string
      includeDemo?: boolean
      limit?: number
    }) => ipcRenderer.invoke('studio:invoices:list', args ?? {}),
    getInvoice: (id: string) => ipcRenderer.invoke('studio:invoices:get', { id }),
    createInvoice: (payload: unknown) => ipcRenderer.invoke('studio:invoices:create', payload),
    updateInvoice: (payload: unknown) => ipcRenderer.invoke('studio:invoices:update', payload),
    transitionInvoice: (payload: unknown) => ipcRenderer.invoke('studio:invoices:transition', payload),
    listLedgerEvents: (args?: {
      clientId?: string
      invoiceId?: string
      includeDemo?: boolean
      limit?: number
    }) => ipcRenderer.invoke('studio:ledger:list', args ?? {}),
    assertLedgerImmutable: (args: { id: string; mutate: 'update' | 'delete' }) =>
      ipcRenderer.invoke('studio:ledger:assertImmutable', args),
    getFinanceSummary: (args?: { includeDemo?: boolean }) =>
      ipcRenderer.invoke('studio:finance:getSummary', args ?? {}),
    getFinanceSettings: () => ipcRenderer.invoke('studio:finance:getSettings'),
    updateFxRate: (args: { rate: number }) => ipcRenderer.invoke('studio:finance:updateFxRate', args),
    onChanged: (callback: (payload: { tables: string[] }) => void): (() => void) => {
      const handler = (_event: Electron.IpcRendererEvent, payload: { tables: string[] }) => callback(payload)
      ipcRenderer.on('studio:changed', handler)
      return () => ipcRenderer.removeListener('studio:changed', handler)
    },
  },

  zoom: {
    in: (): void => {
      const cur = webFrame.getZoomLevel()
      webFrame.setZoomLevel(Math.min(5, cur + 0.5))
    },
    out: (): void => {
      const cur = webFrame.getZoomLevel()
      webFrame.setZoomLevel(Math.max(-3, cur - 0.5))
    },
    reset: (): void => {
      webFrame.setZoomLevel(0)
    },
    getLevel: (): number => webFrame.getZoomLevel(),
  },
})
