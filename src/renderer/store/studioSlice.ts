import type { StateCreator } from 'zustand'
import type { AppState } from './types'
import type { DemoFilter, StudioClient, StudioProject, StudioStatus, BusinessSubView, SettingsTabId } from '../studio/types'

export interface StudioSliceState {
  studioStatus: StudioStatus | null
  studioClients: StudioClient[]
  studioProjects: StudioProject[]
  studioLoading: boolean
  demoFilter: DemoFilter
  showDemoData: boolean
  selectedClientId: string | null
  clientSlideOverOpen: boolean

  loadStudioData: () => Promise<void>
  setDemoFilter: (filter: DemoFilter) => void
  setShowDemoData: (show: boolean) => Promise<void>
  openClientSlideOver: (clientId: string) => void
  closeClientSlideOver: () => void
}

export const createStudioSlice: StateCreator<
  AppState,
  [],
  [],
  StudioSliceState
> = (set, get) => ({
  studioStatus: null,
  studioClients: [],
  studioProjects: [],
  studioLoading: false,
  demoFilter: 'all',
  showDemoData: true,
  selectedClientId: null,
  clientSlideOverOpen: false,

  loadStudioData: async () => {
    set({ studioLoading: true })
    try {
      const statusRes = await window.api.studio.getStatus()
      if (!statusRes.ok) throw new Error(statusRes.error)

      const settingsRes = await window.api.studio.getSettings([
        'show_demo_data',
        'business_sub_view',
        'settings_tab',
      ])
      const showDemo = settingsRes.ok ? settingsRes.data?.show_demo_data !== 'false' : true
      const businessSubView: BusinessSubView =
        settingsRes.ok && settingsRes.data?.business_sub_view === 'retainers'
          ? 'retainers'
          : settingsRes.ok && settingsRes.data?.business_sub_view === 'finance'
            ? 'finance'
            : 'clients'
      const settingsTabRaw = settingsRes.ok ? settingsRes.data?.settings_tab : null
      const settingsTab: SettingsTabId =
        settingsTabRaw === 'profile' ||
        settingsTabRaw === 'finance' ||
        settingsTabRaw === 'crm' ||
        settingsTabRaw === 'mcp' ||
        settingsTabRaw === 'diagnostics'
          ? settingsTabRaw
          : 'appearance'

      const includeDemo = showDemo
      const [clientsRes, projectsRes] = await Promise.all([
        window.api.studio.listClients({ includeDemo }),
        window.api.studio.listProjects({ includeDemo }),
      ])

      if (!clientsRes.ok) throw new Error(clientsRes.error)
      if (!projectsRes.ok) throw new Error(projectsRes.error)

      set({
        studioStatus: statusRes.data as StudioStatus,
        studioClients: clientsRes.data as StudioClient[],
        studioProjects: projectsRes.data as StudioProject[],
        showDemoData: showDemo,
        businessSubView,
        settingsTab,
      })
    } catch (err) {
      get().showToast(err instanceof Error ? err.message : String(err), 'error')
    } finally {
      set({ studioLoading: false })
    }
  },

  setDemoFilter: (filter) => set({ demoFilter: filter }),

  setShowDemoData: async (show) => {
    const res = await window.api.studio.setSettings({ show_demo_data: show ? 'true' : 'false' })
    if (!res.ok) {
      get().showToast(res.error, 'error')
      return
    }
    set({ showDemoData: show, ...(show ? {} : { demoFilter: 'live' as const }) })
    await get().loadStudioData()
  },

  openClientSlideOver: (clientId) => set({ selectedClientId: clientId, clientSlideOverOpen: true }),
  closeClientSlideOver: () => set({ clientSlideOverOpen: false, selectedClientId: null }),
})
