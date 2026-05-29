/// <reference types="vite/client" />

interface TrackerAPI {
  read(): Promise<string | null>
  write(json: string): Promise<{ success: boolean; error?: string }>
  getPath(): Promise<string | null>
  getFileInfo(): Promise<{
    exists: boolean
    size: number
    lastModified: string | null
    watcherActive: boolean
  }>
  onUpdated(callback: (json: string) => void): () => void
  previewRegenerate(): Promise<{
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
  }>
  commitRegenerate(afterJson: string): Promise<{ success: boolean; state?: unknown; error?: string }>
}

interface WorkspaceStatus {
  configured: boolean
  source: 'workspace-config' | 'env' | null
  profile: 'owsso' | null
  projectRoot: string | null
  trackerPath: string | null
  trackerExists: boolean
  roadmapPath: string | null
  roadmapExists: boolean
  manifestoPath: string | null
  manifestoExists: boolean
}

interface WorkspaceAPI {
  getStatus(): Promise<WorkspaceStatus>
  chooseProjectFolder(): Promise<{ canceled: boolean; status: WorkspaceStatus }>
  createStarterRoadmap(): Promise<{ created: string[]; status: WorkspaceStatus }>
  importRoadmap(): Promise<{ canceled: boolean; imported?: string; status: WorkspaceStatus }>
  generateTracker(): Promise<{
    state: unknown
    counts: { milestones: number; subtasks: number; categories: number; checklistItems: number }
    status: WorkspaceStatus
  }>
}

type GitResult =
  | { status: 'success'; message: string; branch: string; filesChanged: number }
  | { status: 'nothing' }
  | { status: 'error'; error: string }

interface GitAPI {
  commitAndPush(): Promise<GitResult>
}

interface Window {
  api: {
    platform: string
    tracker: TrackerAPI
    workspace: WorkspaceAPI
    owsso: {
      listProjects(): Promise<Array<{
        id: string
        name: string
        path: string
        category: string
        hasRoadmap: boolean
        hasTracker: boolean
        kindTags: Array<'creative' | 'code' | 'mixed' | 'general'>
      }>>
      switchProject(projectPath: string): Promise<WorkspaceStatus>
    }
    git: GitAPI
    appearance: {
      syncWindowBg(color: string): Promise<void>
    }
    studio: {
      getStatus(): Promise<{ ok: boolean; data?: import('./studio/types').StudioStatus; error?: string }>
      listClients(args?: { lifecycleStage?: string; includeDemo?: boolean }): Promise<{ ok: boolean; data?: import('./studio/types').StudioClient[]; error?: string }>
      getClient(id: string): Promise<{ ok: boolean; data?: import('./studio/types').StudioClient; error?: string }>
      listProjects(args?: { clientId?: string; includeDemo?: boolean; status?: string }): Promise<{ ok: boolean; data?: import('./studio/types').StudioProject[]; error?: string }>
      getProject(id: string): Promise<{ ok: boolean; data?: import('./studio/types').StudioProject; error?: string }>
      getSettings(keys?: string[]): Promise<{ ok: boolean; data?: Record<string, string | null>; error?: string }>
      setSettings(patch: Record<string, string>): Promise<{ ok: boolean; data?: { ok: boolean }; error?: string }>
      exportDiagnostics(args?: { verbosePii?: boolean }): Promise<{ ok: boolean; data?: { zipPath: string }; error?: string }>
      getProjectsRoot(): Promise<{ ok: boolean; data?: import('./studio/types').ProjectsRootStatus; error?: string; code?: string }>
      chooseProjectsRoot(): Promise<{ ok: boolean; data?: { canceled: boolean; status: import('./studio/types').ProjectsRootStatus }; error?: string; code?: string }>
      setProjectsRoot(path: string): Promise<{ ok: boolean; data?: import('./studio/types').ProjectsRootStatus; error?: string; code?: string }>
      createClient(payload: unknown): Promise<{ ok: boolean; data?: import('./studio/types').StudioClient; error?: string; code?: string }>
      updateClient(payload: unknown): Promise<{ ok: boolean; data?: import('./studio/types').StudioClient; error?: string; code?: string }>
      deleteClient(id: string): Promise<{ ok: boolean; data?: { deleted: boolean }; error?: string; code?: string }>
      purgeDemoData(): Promise<{ ok: boolean; data?: { purged: boolean }; error?: string; code?: string }>
      listClientTimeline(args: {
        clientId: string
        types?: string[]
        includeDemo?: boolean
        month?: string
        limit?: number
        offset?: number
      }): Promise<{ ok: boolean; data?: import('./studio/types').TimelineEvent[]; error?: string; code?: string }>
      listTimelineMonths(clientId: string, includeDemo?: boolean): Promise<{ ok: boolean; data?: string[]; error?: string; code?: string }>
      createProject(payload: unknown): Promise<{ ok: boolean; data?: import('./studio/types').StudioProject; error?: string; code?: string }>
      updateProject(payload: unknown): Promise<{ ok: boolean; data?: import('./studio/types').StudioProject; error?: string; code?: string }>
      deleteProject(id: string): Promise<{ ok: boolean; data?: { deleted: boolean }; error?: string; code?: string }>
      refreshProjectFolder(id: string): Promise<{ ok: boolean; data?: import('./studio/types').StudioProject; error?: string; code?: string }>
      listRetainers(args?: { clientId?: string; includeDemo?: boolean }): Promise<{ ok: boolean; data?: import('./studio/types').StudioRetainer[]; error?: string; code?: string }>
      createRetainer(payload: unknown): Promise<{ ok: boolean; data?: import('./studio/types').StudioRetainer; error?: string; code?: string }>
      getTodayPayload(args?: { includeDemo?: boolean }): Promise<{ ok: boolean; data?: import('@owsso/studio-types').TodayPayload; error?: string; code?: string }>
      searchQuery(args: { q: string; limit?: number; includeDemo?: boolean }): Promise<{ ok: boolean; data?: import('@owsso/studio-types').SearchResult[]; error?: string; code?: string }>
      getContextForProject(projectId: string): Promise<{ ok: boolean; data?: { client_name: string | null; retainer_burn_percent: number | null; retainer_name: string | null }; error?: string; code?: string }>
      getKillSwitch(): Promise<{ ok: boolean; data?: { active: boolean }; error?: string; code?: string }>
      engageKillSwitch(args?: { active?: boolean }): Promise<{ ok: boolean; data?: { active: boolean }; error?: string; code?: string }>
      listTimeEntries(args?: { projectId?: string; taskId?: string; includeDemo?: boolean; limit?: number }): Promise<{ ok: boolean; data?: import('@owsso/studio-types').TimeEntry[]; error?: string; code?: string }>
      createTimeEntry(payload: unknown): Promise<{ ok: boolean; data?: import('@owsso/studio-types').TimeEntry; error?: string; code?: string }>
      getActiveTimer(): Promise<{ ok: boolean; data?: import('./store/timeSlice').ActiveTimerState | null; error?: string; code?: string }>
      startTimer(args: { projectId: string; taskId?: string | null; billable?: boolean }): Promise<{ ok: boolean; data?: import('./store/timeSlice').ActiveTimerState; error?: string; code?: string }>
      stopTimer(): Promise<{ ok: boolean; data?: import('@owsso/studio-types').TimeEntry; error?: string; code?: string }>
      getRetainerBurn(id: string, includeDemo?: boolean): Promise<{ ok: boolean; data?: import('@owsso/studio-types').RetainerBurnSnippet; error?: string; code?: string }>
      listInvoices(args?: { status?: string; createdBy?: string; clientId?: string; includeDemo?: boolean; limit?: number }): Promise<{ ok: boolean; data?: import('@owsso/studio-types').Invoice[]; error?: string; code?: string }>
      getInvoice(id: string): Promise<{ ok: boolean; data?: import('@owsso/studio-types').Invoice; error?: string; code?: string }>
      createInvoice(payload: unknown): Promise<{ ok: boolean; data?: import('@owsso/studio-types').Invoice; error?: string; code?: string }>
      updateInvoice(payload: unknown): Promise<{ ok: boolean; data?: import('@owsso/studio-types').Invoice; error?: string; code?: string }>
      transitionInvoice(payload: unknown): Promise<{ ok: boolean; data?: import('@owsso/studio-types').Invoice; error?: string; code?: string }>
      listLedgerEvents(args?: { clientId?: string; invoiceId?: string; includeDemo?: boolean; limit?: number }): Promise<{ ok: boolean; data?: import('@owsso/studio-types').LedgerEvent[]; error?: string; code?: string }>
      assertLedgerImmutable(args: { id: string; mutate: 'update' | 'delete' }): Promise<{ ok: boolean; data?: { immutable: boolean }; error?: string; code?: string }>
      getFinanceSummary(args?: { includeDemo?: boolean }): Promise<{ ok: boolean; data?: import('./components/business/finance-types').FinanceSummaryState; error?: string; code?: string }>
      getFinanceSettings(): Promise<{ ok: boolean; data?: Record<string, string | null>; error?: string; code?: string }>
      updateFxRate(args: { rate: number }): Promise<{ ok: boolean; data?: Record<string, string | null>; error?: string; code?: string }>
      approveInvoiceWithPdf(args: { id: string; expected_updated_at: string }): Promise<{ ok: boolean; data?: { invoice: import('@owsso/studio-types').Invoice; pdf: { localPath: string; drivePath: string | null } }; error?: string; code?: string }>
      sendInvoice(args: { invoiceId: string; expected_updated_at: string; channel?: 'email' | 'whatsapp' | null }): Promise<{ ok: boolean; data?: { invoice: import('@owsso/studio-types').Invoice; channel: string; uri: string; pdf: { localPath: string; drivePath: string | null } }; error?: string; code?: string }>
      markInvoicePaid(args: { id: string; expected_updated_at: string }): Promise<{ ok: boolean; data?: { invoice: import('@owsso/studio-types').Invoice; celebrate: boolean }; error?: string; code?: string }>
      getSendChannel(clientId: string): Promise<{ ok: boolean; data?: { channel: 'email' | 'whatsapp' | null }; error?: string; code?: string }>
      exportSnapshot(args?: { verbosePii?: boolean }): Promise<{ ok: boolean; data?: unknown; error?: string; code?: string }>
      onChanged(callback: (payload: { tables: string[] }) => void): () => void
    }
    zoom: {
      in(): void
      out(): void
      reset(): void
      getLevel(): number
    }
  }
}
