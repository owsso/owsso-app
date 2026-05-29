import type { StateCreator } from 'zustand'
import type { AppState } from './types'
import type {
  BusinessSubView,
  SettingsTabId,
  StudioClient,
  StudioProject,
  StudioRetainer,
  TimelineEvent,
  TimelineEventType,
} from '../studio/types'
import { LIFECYCLE_STAGES } from '../studio/types'

const FOLDER_WARN_INTERVAL_MS = 5 * 60 * 1000
const folderWarnAt = new Map<string, number>()

export interface BusinessSliceState {
  businessSubView: BusinessSubView
  settingsTab: SettingsTabId
  lifecycleFilter: string | null
  selectedBusinessClientId: string | null
  timelineMonth: string | null
  timelineTypeFilter: TimelineEventType
  clientTimeline: TimelineEvent[]
  timelineMonths: string[]
  studioRetainers: StudioRetainer[]
  businessDetailLoading: boolean
  clientModalOpen: boolean
  clientModalMode: 'create' | 'edit'
  projectModalOpen: boolean
  projectModalClientId: string | null

  setBusinessSubView: (view: BusinessSubView) => Promise<void>
  setSettingsTab: (tab: SettingsTabId) => Promise<void>
  setLifecycleFilter: (stage: string | null) => void
  selectBusinessClient: (clientId: string | null) => Promise<void>
  setTimelineMonth: (month: string | null) => void
  setTimelineTypeFilter: (type: TimelineEventType) => void
  loadClientDetail: (clientId: string) => Promise<void>
  openClientModal: (mode: 'create' | 'edit') => void
  closeClientModal: () => void
  openProjectModal: (clientId: string) => void
  closeProjectModal: () => void
  createClient: (payload: Partial<StudioClient>) => Promise<boolean>
  updateClient: (id: string, expectedUpdatedAt: string, patch: Partial<StudioClient>) => Promise<boolean>
  deleteClient: (id: string) => Promise<boolean>
  createProject: (payload: Partial<StudioProject> & { name: string; client_id?: string | null }) => Promise<boolean>
  updateProject: (
    id: string,
    expectedUpdatedAt: string,
    patch: Partial<StudioProject>
  ) => Promise<boolean>
  refreshProjectFolder: (projectId: string) => Promise<void>
  focusProjectFolder: (project: StudioProject) => Promise<void>
  purgeDemoData: () => Promise<boolean>
  loadRetainers: () => Promise<void>
}

export const createBusinessSlice: StateCreator<AppState, [], [], BusinessSliceState> = (set, get) => ({
  businessSubView: 'clients',
  settingsTab: 'appearance',
  lifecycleFilter: null,
  selectedBusinessClientId: null,
  timelineMonth: null,
  timelineTypeFilter: 'all',
  clientTimeline: [],
  timelineMonths: [],
  studioRetainers: [],
  businessDetailLoading: false,
  clientModalOpen: false,
  clientModalMode: 'create',
  projectModalOpen: false,
  projectModalClientId: null,

  setBusinessSubView: async (view) => {
    set({ businessSubView: view })
    await window.api.studio.setSettings({ business_sub_view: view })
    if (view === 'retainers') await get().loadRetainers()
    if (view === 'finance') await get().loadFinanceData()
  },

  setSettingsTab: async (tab) => {
    set({ settingsTab: tab })
    await window.api.studio.setSettings({ settings_tab: tab })
  },

  setLifecycleFilter: (stage) => set({ lifecycleFilter: stage }),

  selectBusinessClient: async (clientId) => {
    set({ selectedBusinessClientId: clientId, timelineMonth: null })
    if (clientId) await get().loadClientDetail(clientId)
    else set({ clientTimeline: [], timelineMonths: [] })
  },

  setTimelineMonth: (month) => {
    set({ timelineMonth: month })
    const clientId = get().selectedBusinessClientId
    if (clientId) void get().loadClientDetail(clientId)
  },

  setTimelineTypeFilter: (type) => {
    set({ timelineTypeFilter: type })
    const clientId = get().selectedBusinessClientId
    if (clientId) void get().loadClientDetail(clientId)
  },

  loadClientDetail: async (clientId) => {
    set({ businessDetailLoading: true })
    try {
      const showDemo = get().showDemoData
      const typeFilter = get().timelineTypeFilter
      const types = typeFilter === 'all' ? undefined : [typeFilter]
      const month = get().timelineMonth ?? undefined

      const [monthsRes, timelineRes, projectsRes, retainersRes] = await Promise.all([
        window.api.studio.listTimelineMonths(clientId, showDemo),
        window.api.studio.listClientTimeline({ clientId, includeDemo: showDemo, types, month, limit: 200 }),
        window.api.studio.listProjects({ clientId, includeDemo: showDemo }),
        window.api.studio.listRetainers({ clientId, includeDemo: showDemo }),
      ])

      if (!monthsRes.ok) throw new Error(monthsRes.error)
      if (!timelineRes.ok) throw new Error(timelineRes.error)
      if (!projectsRes.ok) throw new Error(projectsRes.error)
      if (!retainersRes.ok) throw new Error(retainersRes.error)

      set({
        timelineMonths: monthsRes.data ?? [],
        clientTimeline: timelineRes.data ?? [],
        studioProjects: mergeProjectsForClient(get().studioProjects, projectsRes.data ?? []),
        studioRetainers: mergeRetainersForClient(get().studioRetainers, retainersRes.data ?? []),
      })
    } catch (err) {
      get().showToast(err instanceof Error ? err.message : String(err), 'error')
    } finally {
      set({ businessDetailLoading: false })
    }
  },

  openClientModal: (mode) => set({ clientModalOpen: true, clientModalMode: mode }),
  closeClientModal: () => set({ clientModalOpen: false }),
  openProjectModal: (clientId) => set({ projectModalOpen: true, projectModalClientId: clientId }),
  closeProjectModal: () => set({ projectModalOpen: false, projectModalClientId: null }),

  createClient: async (payload) => {
    const res = await window.api.studio.createClient({
      name: payload.name ?? 'Untitled client',
      name_ar: payload.name_ar ?? undefined,
      lifecycle_stage: payload.lifecycle_stage ?? 'lead',
      tax_rate: payload.tax_rate ?? null,
      currency: payload.currency ?? 'USD',
      email: payload.email ?? null,
      phone: payload.phone ?? null,
      notes: payload.notes ?? null,
      is_demo: false,
    })
    if (!res.ok) {
      get().showToast(res.error, 'error')
      return false
    }
    get().showToast('Client created.', 'success')
    await get().loadStudioData()
    if (res.data) await get().selectBusinessClient(res.data.id)
    return true
  },

  updateClient: async (id, expectedUpdatedAt, patch) => {
    const res = await window.api.studio.updateClient({ id, expected_updated_at: expectedUpdatedAt, patch })
    if (!res.ok) {
      get().showToast(res.error, 'error')
      return false
    }
    get().showToast('Client saved.', 'success')
    await get().loadStudioData()
    await get().loadClientDetail(id)
    return true
  },

  deleteClient: async (id) => {
    const res = await window.api.studio.deleteClient(id)
    if (!res.ok) {
      get().showToast(res.error, 'error')
      return false
    }
    get().showToast('Client deleted.', 'success')
    set({ selectedBusinessClientId: null, clientTimeline: [] })
    await get().loadStudioData()
    return true
  },

  createProject: async (payload) => {
    const res = await window.api.studio.createProject({
      name: payload.name,
      client_id: payload.client_id ?? null,
      drive_folder: payload.drive_folder ?? null,
      tracker_path: payload.tracker_path ?? null,
      service_type: payload.service_type ?? null,
      status: payload.status ?? 'lead',
      is_demo: false,
      is_personal: payload.is_personal ?? false,
    })
    if (!res.ok) {
      get().showToast(res.error, 'error')
      return false
    }
    get().showToast('Project created.', 'success')
    await get().loadStudioData()
    if (payload.client_id) await get().loadClientDetail(payload.client_id)
    return true
  },

  updateProject: async (id, expectedUpdatedAt, patch) => {
    const res = await window.api.studio.updateProject({ id, expected_updated_at: expectedUpdatedAt, patch })
    if (!res.ok) {
      get().showToast(res.error, 'error')
      return false
    }
    get().showToast('Project saved.', 'success')
    await get().loadStudioData()
    const clientId = get().selectedBusinessClientId
    if (clientId) await get().loadClientDetail(clientId)
    return true
  },

  refreshProjectFolder: async (projectId) => {
    const res = await window.api.studio.refreshProjectFolder(projectId)
    if (!res.ok) {
      get().showToast(res.error, 'error')
      return
    }
    await get().loadStudioData()
    const clientId = get().selectedBusinessClientId
    if (clientId) await get().loadClientDetail(clientId)
  },

  focusProjectFolder: async (project) => {
    await get().refreshProjectFolder(project.id)
    const refreshed = get().studioProjects.find((p) => p.id === project.id) ?? project
    if (!refreshed.folder_missing) return
    const now = Date.now()
    const last = folderWarnAt.get(project.id) ?? 0
    if (now - last < FOLDER_WARN_INTERVAL_MS) return
    folderWarnAt.set(project.id, now)
    get().showToast(`Drive folder missing for ${project.name}. Link or refresh when available.`, 'info')
  },

  purgeDemoData: async () => {
    const res = await window.api.studio.purgeDemoData()
    if (!res.ok) {
      get().showToast(res.error, 'error')
      return false
    }
    await get().setShowDemoData(false)
    set({ selectedBusinessClientId: null, clientTimeline: [], timelineMonths: [] })
    get().showToast('Demo data purged.', 'success')
    return true
  },

  loadRetainers: async () => {
    const res = await window.api.studio.listRetainers({ includeDemo: get().showDemoData })
    if (!res.ok) {
      get().showToast(res.error, 'error')
      return
    }
    set({ studioRetainers: res.data ?? [] })
  },
})

function mergeRetainersForClient(existing: StudioRetainer[], forClient: StudioRetainer[]): StudioRetainer[] {
  if (forClient.length === 0) return existing
  const ids = new Set(forClient.map((r) => r.id))
  return [...existing.filter((r) => !ids.has(r.id)), ...forClient]
}

function mergeProjectsForClient(existing: StudioProject[], forClient: StudioProject[]): StudioProject[] {
  if (forClient.length === 0) return existing
  const ids = new Set(forClient.map((p) => p.id))
  return [...existing.filter((p) => !ids.has(p.id)), ...forClient]
}

export { LIFECYCLE_STAGES }
