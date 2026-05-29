import { create } from 'zustand'
import { type AppState } from './store/types'
import { createCoreSlice } from './store/coreSlice'
import { createAppearanceSlice } from './store/appearanceSlice'
import { createTrackerMutationSlice, isExternalRefreshSuppressed } from './store/trackerMutationSlice'
import { createStudioSlice } from './store/studioSlice'
import { createBusinessSlice } from './store/businessSlice'
import { createTodaySlice } from './store/todaySlice'
import { createTimeSlice } from './store/timeSlice'
import { createFinanceSlice } from './store/financeSlice'
import type { TrackerState, Project, Lead, GtmEvent, ContentItem, OutreachBatch, ProgrammaticPage } from '../main/parser'

// Re-export types and selectors for backwards compatibility
export * from './store/types'
export * from './store/selectors'
export type { TrackerState, Project, Lead, GtmEvent, ContentItem, OutreachBatch, ProgrammaticPage }

export const useStore = create<AppState>()((...a) => ({
  ...createCoreSlice(...a),
  ...createAppearanceSlice(...a),
  ...createTrackerMutationSlice(...a),
  ...createStudioSlice(...a),
  ...createBusinessSlice(...a),
  ...createTodaySlice(...a),
  ...createTimeSlice(...a),
  ...createFinanceSlice(...a),
}))

// ─── Initialize ──────────────────────────────────────────────────────────────

let initialized = false
let cleanupWatcher: (() => void) | null = null

/**
 * Re-fetch the tracker from disk and reseat the store. Used by the onboarding
 * flow after the user generates a tracker (and by anywhere that needs to
 * force a fresh read without mutating).
 */
export async function loadTrackerFromWorkspace(): Promise<void> {
  const { setTracker, setWorkspaceStatus, setLoading, setError, setSynced } = useStore.getState()
  setLoading(true)
  setError(null)
  try {
    const workspaceStatus = await window.api.workspace.getStatus()
    setWorkspaceStatus(workspaceStatus)
    const json = workspaceStatus.trackerExists ? await window.api.tracker.read() : null
    if (json && workspaceStatus.trackerExists) {
      const parsed = JSON.parse(json) as TrackerState
      if (!parsed || typeof parsed !== 'object' || !parsed.project || !parsed.milestones || !parsed.submission_checklist) {
        throw new Error('Tracker file is missing required fields (project, milestones, submission_checklist).')
      }
      setTracker(parsed)
      setSynced(true)
    } else {
      setTracker(null)
      setSynced(false)
    }
  } catch (err) {
    setError(err instanceof Error ? err.message : String(err))
    setTracker(null)
    setSynced(false)
  } finally {
    setLoading(false)
  }
}

export async function initStore(): Promise<void> {
  if (initialized) return
  initialized = true

  const { setTracker, setWorkspaceStatus, setLoading, setError, setSynced } = useStore.getState()

  try {
    const workspaceStatus = await window.api.workspace.getStatus()
    setWorkspaceStatus(workspaceStatus)

    const json = workspaceStatus.trackerExists ? await window.api.tracker.read() : null
    if (json && workspaceStatus.trackerExists) {
      const parsed = JSON.parse(json) as TrackerState
      if (!parsed || typeof parsed !== 'object' || !parsed.project || !parsed.milestones || !parsed.submission_checklist) {
        throw new Error('Tracker file is missing required fields (project, milestones, submission_checklist).')
      }
      setTracker(parsed)
      setSynced(true)
    } else {
      setTracker(null)
      setSynced(false)
    }
  } catch (err) {
    setError(err instanceof Error ? err.message : String(err))
    setTracker(null)
    setSynced(false)
  } finally {
    setLoading(false)
  }

  await useStore.getState().loadStudioData()
  await useStore.getState().loadTodayPayload()
  await useStore.getState().loadActiveTimer()

  if (cleanupWatcher) cleanupWatcher()
  cleanupWatcher = window.api.tracker.onUpdated((latest) => {
    if (isExternalRefreshSuppressed()) return
    try {
      const parsed = JSON.parse(latest) as TrackerState
      if (!parsed || typeof parsed !== 'object' || !parsed.project || !parsed.milestones || !parsed.submission_checklist) {
        throw new Error('Tracker file is missing required fields (project, milestones, submission_checklist).')
      }
      useStore.getState().setTracker(parsed)
      useStore.getState().setError(null)
    } catch (err) {
      console.warn('Failed to parse tracker update:', err)
    }
  })

  window.api.studio.onChanged(() => {
    void useStore.getState().loadStudioData()
    void useStore.getState().loadTodayPayload()
    void useStore.getState().loadActiveTimer()
    void useStore.getState().loadRetainerBurnRows()
  })
}
