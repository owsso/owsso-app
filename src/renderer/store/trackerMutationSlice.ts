import type { StateCreator } from 'zustand'
import { type AppState } from './types'
import type {
  TrackerState,
  Lead,
  GtmEvent,
  ContentItem,
  OutreachBatch,
  ProgrammaticPage,
} from '../../main/parser'
import {
  selectCurrentWeek,
  selectScheduleStatus,
  selectTotalSubtasks,
  selectDoneSubtasks,
} from './selectors'

let writeTimer: ReturnType<typeof setTimeout> | null = null
let suppressExternalRefresh = false

function scheduleWriteBack(tracker: TrackerState): void {
  if (writeTimer) clearTimeout(writeTimer)
  writeTimer = setTimeout(async () => {
    suppressExternalRefresh = true
    await window.api.tracker.write(JSON.stringify(tracker, null, 2))
    setTimeout(() => {
      suppressExternalRefresh = false
    }, 700)
  }, 500)
}

export function isExternalRefreshSuppressed(): boolean {
  return suppressExternalRefresh
}

function makeId(prefix: string): string {
  const ts = Date.now().toString(36)
  const rand = Math.random().toString(36).slice(2, 8)
  return `${prefix}_${ts}${rand}`
}

function nowIso(): string {
  return new Date().toISOString()
}

const OPERATOR_ANSWER_PREFIX = 'Operator answer (locked '

export const createTrackerMutationSlice: StateCreator<
  AppState,
  [],
  [],
  Pick<
    AppState,
    | 'updateTracker'
    | 'lockDecision'
    | 'unlockDecision'
    | 'addLead'
    | 'updateLead'
    | 'removeLead'
    | 'addEvent'
    | 'updateEvent'
    | 'removeEvent'
    | 'addContentItem'
    | 'updateContentItem'
    | 'removeContentItem'
    | 'addOutreachBatch'
    | 'updateOutreachBatch'
    | 'removeOutreachBatch'
    | 'addProgrammaticPage'
    | 'updateProgrammaticPage'
    | 'removeProgrammaticPage'
  >
> = (set, get) => ({
  updateTracker: (updater) => {
    const tracker = get().tracker
    if (!tracker) return
    const next = structuredClone(tracker) as TrackerState
    updater(next)
    
    // Recompute derived fields before writing.
    const total = next.milestones.reduce((s, m) => s + m.subtasks.length, 0)
    const done = next.milestones.reduce(
      (s, m) => s + m.subtasks.filter((t) => t.done).length, 0
    )
    next.project.overall_progress = total > 0 ? parseFloat((done / total).toFixed(4)) : 0
    next.project.current_week = selectCurrentWeek(next)
    next.project.schedule_status = selectScheduleStatus(next)
    
    // Per-project metadata (used by ProjectSwitcher's progress %)
    if (next.projects && next.projects.length > 0) {
      for (const p of next.projects) {
        const projTotal = selectTotalSubtasks(next, p.id)
        const projDone = selectDoneSubtasks(next, p.id)
        p.metadata.overall_progress =
          projTotal > 0 ? parseFloat((projDone / projTotal).toFixed(4)) : 0
      }
    }
    set({ tracker: next })
    scheduleWriteBack(next)
  },

  lockDecision: (taskId, answer) => {
    get().updateTracker((draft) => {
      for (const m of draft.milestones) {
        const task = m.subtasks.find((s) => s.id === taskId)
        if (!task) continue
        task.status = 'done'
        task.done = true
        task.completed_at = nowIso()
        const stamp = `${OPERATOR_ANSWER_PREFIX}${nowIso()}): ${answer.trim()}`
        const constraints = task.constraints ?? []
        const filtered = constraints.filter((c) => !c.startsWith(OPERATOR_ANSWER_PREFIX))
        task.constraints = [...filtered, stamp]
        return
      }
    })
  },

  unlockDecision: (taskId) => {
    get().updateTracker((draft) => {
      for (const m of draft.milestones) {
        const task = m.subtasks.find((s) => s.id === taskId)
        if (!task) continue
        task.status = 'todo'
        task.done = false
        task.completed_at = null
        const constraints = task.constraints ?? []
        task.constraints = constraints.filter((c) => !c.startsWith(OPERATOR_ANSWER_PREFIX))
        return
      }
    })
  },

  addLead: (lead) => {
    get().updateTracker((draft) => {
      if (!draft.leads) draft.leads = []
      const ts = nowIso()
      draft.leads.push({ ...(lead as Lead), id: makeId('lead'), created_at: ts, updated_at: ts })
    })
  },

  updateLead: (id, patch) => {
    get().updateTracker((draft) => {
      const lead = (draft.leads ?? []).find((l) => l.id === id)
      if (!lead) return
      Object.assign(lead, patch, { updated_at: nowIso() })
    })
  },

  removeLead: (id) => {
    get().updateTracker((draft) => {
      if (draft.leads) draft.leads = draft.leads.filter((l) => l.id !== id)
    })
  },

  addEvent: (event) => {
    get().updateTracker((draft) => {
      if (!draft.events) draft.events = []
      const ts = nowIso()
      draft.events.push({ ...(event as GtmEvent), id: makeId('event'), created_at: ts, updated_at: ts })
    })
  },

  updateEvent: (id, patch) => {
    get().updateTracker((draft) => {
      const ev = (draft.events ?? []).find((e) => e.id === id)
      if (!ev) return
      Object.assign(ev, patch, { updated_at: nowIso() })
    })
  },

  removeEvent: (id) => {
    get().updateTracker((draft) => {
      if (draft.events) draft.events = draft.events.filter((e) => e.id !== id)
    })
  },

  addContentItem: (item) => {
    get().updateTracker((draft) => {
      if (!draft.content_items) draft.content_items = []
      const ts = nowIso()
      draft.content_items.push({ ...(item as ContentItem), id: makeId('content'), created_at: ts, updated_at: ts })
    })
  },

  updateContentItem: (id, patch) => {
    get().updateTracker((draft) => {
      const it = (draft.content_items ?? []).find((c) => c.id === id)
      if (!it) return
      Object.assign(it, patch, { updated_at: nowIso() })
    })
  },

  removeContentItem: (id) => {
    get().updateTracker((draft) => {
      if (draft.content_items) draft.content_items = draft.content_items.filter((c) => c.id !== id)
    })
  },

  addOutreachBatch: (batch) => {
    get().updateTracker((draft) => {
      if (!draft.outreach_batches) draft.outreach_batches = []
      const ts = nowIso()
      draft.outreach_batches.push({ ...(batch as OutreachBatch), id: makeId('outreach'), created_at: ts, updated_at: ts })
    })
  },

  updateOutreachBatch: (id, patch) => {
    get().updateTracker((draft) => {
      const ob = (draft.outreach_batches ?? []).find((o) => o.id === id)
      if (!ob) return
      Object.assign(ob, patch, { updated_at: nowIso() })
    })
  },

  removeOutreachBatch: (id) => {
    get().updateTracker((draft) => {
      if (draft.outreach_batches) draft.outreach_batches = draft.outreach_batches.filter((o) => o.id !== id)
    })
  },

  addProgrammaticPage: (page) => {
    get().updateTracker((draft) => {
      if (!draft.programmatic_pages) draft.programmatic_pages = []
      const ts = nowIso()
      draft.programmatic_pages.push({ ...(page as ProgrammaticPage), id: makeId('pgm'), created_at: ts, updated_at: ts })
    })
  },

  updateProgrammaticPage: (id, patch) => {
    get().updateTracker((draft) => {
      const pg = (draft.programmatic_pages ?? []).find((p) => p.id === id)
      if (!pg) return
      Object.assign(pg, patch, { updated_at: nowIso() })
    })
  },

  removeProgrammaticPage: (id) => {
    get().updateTracker((draft) => {
      if (draft.programmatic_pages) draft.programmatic_pages = draft.programmatic_pages.filter((p) => p.id !== id)
    })
  },
})
