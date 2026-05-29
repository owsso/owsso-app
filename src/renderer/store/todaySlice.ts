import type { StateCreator } from 'zustand'
import type { AppState } from './types'
import type { TodayPayload, SearchResult } from '@owsso/studio-types'

let activeProjectWarnShown = false

export interface ProjectContextBar {
  client_name: string | null
  retainer_burn_percent: number | null
  retainer_name: string | null
}

export interface TodaySliceState {
  todayPayload: TodayPayload | null
  todayLoading: boolean
  searchOpen: boolean
  searchQuery: string
  searchResults: SearchResult[]
  searchLoading: boolean
  helpOpen: boolean
  agentKillSwitchActive: boolean
  projectContext: ProjectContextBar | null

  loadTodayPayload: () => Promise<void>
  setSearchOpen: (open: boolean) => void
  setSearchQuery: (q: string) => void
  runSearch: (q: string) => Promise<void>
  setHelpOpen: (open: boolean) => void
  engageKillSwitch: (active?: boolean) => Promise<void>
  loadProjectContext: (projectId: string | null) => Promise<void>
  navigateToFinance: () => Promise<void>
  openFinanceInvoice: (invoiceId: string) => Promise<void>
}

export const createTodaySlice: StateCreator<AppState, [], [], TodaySliceState> = (set, get) => ({
  todayPayload: null,
  todayLoading: false,
  searchOpen: false,
  searchQuery: '',
  searchResults: [],
  searchLoading: false,
  helpOpen: false,
  agentKillSwitchActive: false,
  projectContext: null,

  loadTodayPayload: async () => {
    set({ todayLoading: true })
    try {
      const includeDemo = get().showDemoData
      const res = await window.api.studio.getTodayPayload({ includeDemo })
      if (!res.ok) throw new Error(res.error)
      const payload = res.data as TodayPayload
      set({
        todayPayload: payload,
        agentKillSwitchActive: payload.agentKillSwitchActive,
      })
      if (payload.activeProjectWarn && !activeProjectWarnShown) {
        activeProjectWarnShown = true
        get().showToast(
          `${payload.activeProjectCount} active projects — Today may feel slow. Pin fewer than 15 for best performance.`,
          'info'
        )
      }
    } catch (err) {
      get().showToast(err instanceof Error ? err.message : String(err), 'error')
    } finally {
      set({ todayLoading: false })
    }
  },

  setSearchOpen: (open) => set({ searchOpen: open, ...(open ? {} : { searchQuery: '', searchResults: [] }) }),

  setSearchQuery: (q) => set({ searchQuery: q }),

  runSearch: async (q) => {
    const trimmed = q.trim()
    set({ searchQuery: trimmed, searchLoading: true })
    if (trimmed.length < 2) {
      set({ searchResults: [], searchLoading: false })
      return
    }
    try {
      const res = await window.api.studio.searchQuery({
        q: trimmed,
        includeDemo: get().showDemoData,
        limit: 24,
      })
      if (!res.ok) throw new Error(res.error)
      set({ searchResults: res.data as SearchResult[] })
    } catch (err) {
      get().showToast(err instanceof Error ? err.message : String(err), 'error')
      set({ searchResults: [] })
    } finally {
      set({ searchLoading: false })
    }
  },

  setHelpOpen: (open) => set({ helpOpen: open }),

  engageKillSwitch: async (active = true) => {
    const res = await window.api.studio.engageKillSwitch({ active })
    if (!res.ok) {
      get().showToast(res.error, 'error')
      return
    }
    set({ agentKillSwitchActive: active })
    get().showToast(
      active ? 'Agent kill-switch engaged — all agent loops should halt.' : 'Agent kill-switch released.',
      active ? 'info' : 'success'
    )
    await get().loadTodayPayload()
  },

  loadProjectContext: async (projectId) => {
    if (!projectId) {
      set({ projectContext: null })
      return
    }
    const res = await window.api.studio.getContextForProject(projectId)
    if (!res.ok) {
      set({ projectContext: null })
      return
    }
    set({ projectContext: res.data as ProjectContextBar })
  },

  navigateToFinance: async () => {
    await get().setBusinessSubView('finance')
    get().setActiveTab('business')
  },

  openFinanceInvoice: async (invoiceId) => {
    await get().setBusinessSubView('finance')
    get().setActiveTab('business')
    await get().selectInvoice(invoiceId)
  },
})
