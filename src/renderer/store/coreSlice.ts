import type { StateCreator } from 'zustand'
import { type AppState, normalizeActiveTab, type TabId, type ProjectId } from './types'

function getInitialProjectId(): ProjectId {
  try {
    const stored = localStorage.getItem('owsso-os-active-project')
    if (stored && stored.trim()) return stored as ProjectId
  } catch { /* ignore */ }
  return 'default'
}

function getInitialTab(): TabId {
  try {
    const stored = localStorage.getItem('owsso-os-active-tab')
    return normalizeActiveTab(stored)
  } catch { /* ignore */ }
  return 'home'
}

export const createCoreSlice: StateCreator<
  AppState,
  [],
  [],
  Pick<
    AppState,
    | 'tracker'
    | 'workspaceStatus'
    | 'loading'
    | 'error'
    | 'synced'
    | 'toasts'
    | 'activeTab'
    | 'activeProjectId'
    | 'selectedMilestoneId'
    | 'setTracker'
    | 'setWorkspaceStatus'
    | 'setActiveTab'
    | 'setActiveProject'
    | 'setSelectedMilestoneId'
    | 'setLoading'
    | 'setError'
    | 'setSynced'
    | 'showToast'
    | 'dismissToast'
  >
> = (set, get) => ({
  tracker: null,
  workspaceStatus: null,
  loading: true,
  error: null,
  synced: false,
  toasts: [],
  activeTab: getInitialTab(),
  activeProjectId: getInitialProjectId(),
  selectedMilestoneId: null,

  setTracker: (data) => set({ tracker: data, error: null }),
  setWorkspaceStatus: (status) => set({ workspaceStatus: status }),
  setActiveTab: (tab) => {
    const next = normalizeActiveTab(tab)
    try {
      localStorage.setItem('owsso-os-active-tab', next)
    } catch {
      /* ignore */
    }
    set({ activeTab: next })
  },
  setActiveProject: (projectId) => {
    try {
      localStorage.setItem('owsso-os-active-project', String(projectId))
    } catch {
      /* ignore */
    }
    const current = normalizeActiveTab(get().activeTab)
    set({ activeProjectId: projectId, activeTab: current })
  },
  setSelectedMilestoneId: (id) => set({ selectedMilestoneId: id }),
  setLoading: (v) => set({ loading: v }),
  setError: (err) => set({ error: err }),
  setSynced: (v) => set({ synced: v }),
  showToast: (message, type = 'info') => {
    const id = Math.random().toString(36).slice(2, 9)
    set((state) => ({
      toasts: [...state.toasts, { id, message, type }],
    }))
  },
  dismissToast: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }))
  },
})
