import type { Milestone, TrackerState, Project } from '../../main/parser'

export type ProjectId = string

/** Stable milestone ordering used across Task Board views. */
export function sortMilestones(milestones: Milestone[]): Milestone[] {
  return [...milestones].sort((a, b) => {
    if (a.week !== b.week) return a.week - b.week
    return a.title.localeCompare(b.title)
  })
}

export function getSortedMilestones(tracker: TrackerState | null): Milestone[] {
  if (!tracker) return []
  return sortMilestones(tracker.milestones)
}

/** Calculate current week from start_date and today */
export function selectCurrentWeek(tracker: TrackerState | null): number {
  if (!tracker) return 1
  const start = new Date(tracker.project.start_date + 'T00:00:00Z')
  const now = new Date()
  const diffMs = now.getTime() - start.getTime()
  if (diffMs < 0) return 1
  return Math.max(1, Math.min(12, Math.floor(diffMs / (7 * 86400000)) + 1))
}

/** Fractional week position for precise NOW marker placement (e.g., 1.85 = day 6 of week 1) */
export function selectCurrentWeekFractional(tracker: TrackerState | null): number {
  if (!tracker) return 1
  const start = new Date(tracker.project.start_date + 'T00:00:00Z')
  const now = new Date()
  const diffMs = now.getTime() - start.getTime()
  if (diffMs < 0) return 1
  const fractional = diffMs / (7 * 86400000) + 1
  return Math.max(1, Math.min(12.99, fractional))
}

/** Resolve phase name for a given week */
export function selectCurrentPhase(tracker: TrackerState | null): string {
  if (!tracker) return ''
  const week = selectCurrentWeek(tracker)
  const phase = tracker.schedule.phases.find(
    (p) => week >= p.start_week && week <= p.end_week
  )
  return phase?.title ?? ''
}

/**
 * Filter milestones by project. When projectId is omitted, returns all
 * milestones (legacy/global mode). When provided, milestones with
 * `project_id` undefined are treated as belonging to `luqdex-product`
 * for back-compat with pre-WS-6 trackers.
 */
export function milestonesScope(
  tracker: TrackerState | null,
  projectId?: ProjectId
): TrackerState['milestones'] {
  if (!tracker) return []
  if (!projectId) return tracker.milestones
  return tracker.milestones.filter((m) => {
    const pid = m.project_id ?? 'luqdex-product'
    return pid === projectId
  })
}

/** Total subtask count — scoped to a project when projectId is supplied. */
export function selectTotalSubtasks(
  tracker: TrackerState | null,
  projectId?: ProjectId
): number {
  return milestonesScope(tracker, projectId).reduce((sum, m) => sum + m.subtasks.length, 0)
}

/** Done subtask count — scoped to a project when projectId is supplied. */
export function selectDoneSubtasks(
  tracker: TrackerState | null,
  projectId?: ProjectId
): number {
  return milestonesScope(tracker, projectId).reduce(
    (sum, m) => sum + m.subtasks.filter((s) => s.done).length,
    0
  )
}

/** Overall progress 0–1 — scoped to a project when projectId is supplied. */
export function selectOverallProgress(
  tracker: TrackerState | null,
  projectId?: ProjectId
): number {
  const total = selectTotalSubtasks(tracker, projectId)
  if (total === 0) return 0
  return selectDoneSubtasks(tracker, projectId) / total
}

/** Derive schedule status from milestone drift values — scoped per project. */
export function selectScheduleStatus(
  tracker: TrackerState | null,
  projectId?: ProjectId
): 'on_track' | 'behind' | 'ahead' {
  const milestones = milestonesScope(tracker, projectId)
  if (milestones.length === 0) return 'on_track'
  const drifts = milestones.map((m) => m.drift_days)
  const maxBehind = Math.max(0, ...drifts) // positive = behind
  const maxAhead = Math.min(0, ...drifts) // negative = ahead
  if (maxBehind > 3) return 'behind'
  if (maxAhead < -3) return 'ahead'
  return 'on_track'
}

/** Per-milestone progress */
export function selectMilestoneProgress(
  milestone: TrackerState['milestones'][number]
): { done: number; total: number; pct: number } {
  const total = milestone.subtasks.length
  const done = milestone.subtasks.filter((s) => s.done).length
  return { done, total, pct: total > 0 ? Math.round((done / total) * 100) : 0 }
}

/** Per-category progress */
export function selectCategoryProgress(
  category: TrackerState['submission_checklist']['categories'][number]
): { done: number; total: number; pct: number } {
  const total = category.items.length
  const done = category.items.filter((i) => i.done).length
  return { done, total, pct: total > 0 ? Math.round((done / total) * 100) : 0 }
}

/**
 * Multi-project: filter milestones to those belonging to a specific project.
 * Falls back to all milestones when project_id isn't set on the milestone
 * (back-compat with pre-WS-6-Build-1 trackers — assume luqdex-product).
 */
export function selectMilestonesForProject(
  tracker: TrackerState | null,
  projectId: ProjectId
): TrackerState['milestones'] {
  if (!tracker) return []
  return tracker.milestones.filter((m) => {
    const pid = m.project_id ?? 'luqdex-product'
    return pid === projectId
  })
}

/**
 * List of projects to surface in the project switcher. Synthesises a single
 * engineering project for pre-migration trackers (`projects` undefined or
 * empty), so the switcher always renders something sensible.
 */
export function selectProjects(tracker: TrackerState | null): Project[] {
  if (!tracker) return []
  const fromTracker = tracker.projects ?? []
  if (fromTracker.length > 0) return fromTracker

  return [
    {
      id: 'luqdex-product',
      title: tracker.project?.name ?? 'Engineering',
      type: 'engineering',
      tab_set: ['swim-lane', 'task-board', 'agent-hub', 'calendar'],
      command_set: 'engineering',
      is_default: true,
      metadata: {
        name: tracker.project?.name ?? 'Engineering',
        start_date: tracker.project?.start_date ?? null,
        target_submit_date: tracker.project?.target_submit_date ?? null,
        schedule_status: tracker.project?.schedule_status ?? 'on_track',
        overall_progress: tracker.project?.overall_progress ?? 0,
      },
    },
  ]
}
