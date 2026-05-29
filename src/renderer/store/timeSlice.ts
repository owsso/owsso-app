import type { StateCreator } from 'zustand'
import type { AppState } from './types'
import type { TimeEntry } from '@owsso/studio-types'
import type { RetainerBurnSnippet } from '@owsso/studio-types'

export interface ActiveTimerState {
  project_id: string
  task_id: string | null
  client_id: string | null
  started_at: string
  billable: boolean
  is_demo: boolean
}

export interface TimeSliceState {
  activeTimer: ActiveTimerState | null
  timerTick: number
  retainerBurnRows: RetainerBurnSnippet[]
  retainerCelebration: { title: string; retainerId: string } | null

  loadActiveTimer: () => Promise<void>
  startTaskTimer: (projectId: string, taskId: string, billable?: boolean) => Promise<boolean>
  stopTaskTimer: () => Promise<TimeEntry | null>
  tickTimer: () => void
  loadRetainerBurnRows: () => Promise<void>
  dismissRetainerCelebration: () => void
  checkRetainerPeriodCelebrations: () => void
}

const celebratedKeys = new Set<string>()

export const createTimeSlice: StateCreator<AppState, [], [], TimeSliceState> = (set, get) => ({
  activeTimer: null,
  timerTick: 0,
  retainerBurnRows: [],
  retainerCelebration: null,

  loadActiveTimer: async () => {
    const res = await window.api.studio.getActiveTimer()
    if (!res.ok) return
    set({ activeTimer: (res.data as ActiveTimerState | null) ?? null })
  },

  startTaskTimer: async (projectId, taskId, billable = true) => {
    const res = await window.api.studio.startTimer({ projectId, taskId, billable })
    if (!res.ok) {
      get().showToast(res.error, 'error')
      return false
    }
    set({ activeTimer: res.data as ActiveTimerState })
    return true
  },

  stopTaskTimer: async () => {
    const res = await window.api.studio.stopTimer()
    if (!res.ok) {
      get().showToast(res.error, 'error')
      return null
    }
    set({ activeTimer: null })
    get().showToast('Time entry saved.', 'success')
    void get().loadTodayPayload()
    void get().loadRetainerBurnRows()
    return res.data as TimeEntry
  },

  tickTimer: () => set((s) => ({ timerTick: s.timerTick + 1 })),

  loadRetainerBurnRows: async () => {
    const includeDemo = get().showDemoData
    const res = await window.api.studio.listRetainers({ includeDemo })
    if (!res.ok) return
    const retainers = res.data as Array<{ id: string; name: string }>
    const burns: RetainerBurnSnippet[] = []
    for (const r of retainers.slice(0, 12)) {
      const burnRes = await window.api.studio.getRetainerBurn(r.id, includeDemo)
      if (burnRes.ok && burnRes.data) burns.push(burnRes.data as RetainerBurnSnippet)
    }
    set({ retainerBurnRows: burns })
    get().checkRetainerPeriodCelebrations()
  },

  dismissRetainerCelebration: () => set({ retainerCelebration: null }),

  checkRetainerPeriodCelebrations: () => {
    const rows = get().retainerBurnRows
    for (const row of rows) {
      if (!row.period_closed) continue
      const key = `${row.retainer_id}:${row.exhaust_label ?? 'closed'}`
      if (celebratedKeys.has(key)) continue
      celebratedKeys.add(key)
      set({
        retainerCelebration: {
          retainerId: row.retainer_id,
          title: `${row.client_name} · ${row.name} period closed`,
        },
      })
      break
    }
  },
})
