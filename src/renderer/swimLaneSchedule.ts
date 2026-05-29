import type { Milestone, TrackerState } from '../main/parser'
import { phaseColor } from './appearance/colors'
import { getMilestoneAccentColor, type DomainLane } from './domainModel'
import { inferProjectKind } from './projectKind'

export interface DisplaySchedulePhase {
  id: string
  title: string
  color: string
  start_week: number
  end_week: number
}

export interface MajorMilestoneMarker {
  label: string
  week: number
  color: string
}

const CREATIVE_PHASE_IDS = new Set([
  'phase_discovery',
  'phase_strategy',
  'phase_identity',
  'phase_delivery',
  'phase_website',
])

/** Hand-placed week columns for the 10 ACI roadmap milestones. */
const ACI_MILESTONE_DISPLAY_WEEK: Record<string, number> = {
  m1_purge_and_foundation_reset: 1,
  m2_multi_llm_and_async_infra: 2,
  m3_scoring_engine: 3,
  m4_catalog_intelligence_engine: 4,
  m5_autopilot_and_guard: 5,
  m6_attribution_pipeline: 6,
  m7_merchant_surfaces: 7,
  m8_ux_polish_and_marketing: 9,
  m9_quality_security_compliance: 10,
  m10_launch_and_post_launch: 11,
}

const ACI_MAJOR_MILESTONES: MajorMilestoneMarker[] = [
  { label: 'Purge Complete', week: 1, color: phaseColor('phase_0_prep') },
  { label: 'Backend Core Done', week: 6, color: phaseColor('phase_2_backend_core') },
  { label: 'Quality Gate', week: 10, color: phaseColor('phase_5_quality') },
  { label: 'App Store Submit', week: 11, color: phaseColor('phase_6_launch') },
]

function fallbackCodePhases(): DisplaySchedulePhase[] {
  return [
    { id: 'phase_0_prep', title: 'Prep', color: phaseColor('phase_0_prep'), start_week: 1, end_week: 1 },
    { id: 'phase_1_foundation', title: 'Foundation', color: phaseColor('phase_1_foundation'), start_week: 2, end_week: 2 },
    { id: 'phase_2_backend_core', title: 'Backend Core', color: phaseColor('phase_2_backend_core'), start_week: 3, end_week: 6 },
    { id: 'phase_3_frontend', title: 'Frontend', color: phaseColor('phase_3_frontend'), start_week: 7, end_week: 8 },
    { id: 'phase_4_ux_polish', title: 'UX Polish', color: phaseColor('phase_4_ux_polish'), start_week: 9, end_week: 9 },
    { id: 'phase_5_quality', title: 'Quality', color: phaseColor('phase_5_quality'), start_week: 10, end_week: 10 },
    { id: 'phase_6_launch', title: 'Launch', color: phaseColor('phase_6_launch'), start_week: 11, end_week: 11 },
    { id: 'phase_7_post_launch', title: 'Post-launch', color: phaseColor('phase_7_post_launch'), start_week: 12, end_week: 12 },
  ]
}

export function getTrackerSchedulePhases(tracker: TrackerState): DisplaySchedulePhase[] {
  const raw = tracker.schedule?.phases ?? []
  if (raw.length === 0) return fallbackCodePhases()

  return raw.map((phase) => ({
    id: phase.id,
    title: phase.title,
    color: phase.color || phaseColor(phase.id),
    start_week: phase.start_week,
    end_week: phase.end_week,
  }))
}

export function getScheduleTotalWeeks(phases: DisplaySchedulePhase[]): number {
  const maxEnd = phases.reduce((max, phase) => Math.max(max, phase.end_week), 0)
  return Math.max(1, maxEnd, 12)
}

export function usesCreativeSwimLanes(tracker: TrackerState): boolean {
  if (inferProjectKind(tracker) === 'creative') return true
  const phases = tracker.schedule?.phases ?? []
  return phases.some((phase) => CREATIVE_PHASE_IDS.has(phase.id))
}

export function getSwimLanes(tracker: TrackerState): DomainLane[] {
  return getTrackerSchedulePhases(tracker).map((phase) => ({
    id: phase.id,
    label: phase.title,
    color: phase.color,
    description: phase.title,
  }))
}

function normalizePhaseKey(value: string): string {
  return value.toLowerCase().replace(/^phase_/, '')
}

export function matchMilestoneToPhaseId(
  milestone: Milestone,
  phases: DisplaySchedulePhase[],
): string | null {
  const keys = [milestone.phase, milestone.domain, milestone.id].filter(Boolean) as string[]

  for (const key of keys) {
    const normalized = normalizePhaseKey(key)
    const match = phases.find((phase) => {
      const phaseKey = normalizePhaseKey(phase.id)
      return (
        phase.id === key ||
        phaseKey === normalized ||
        normalizePhaseKey(phase.title) === normalized
      )
    })
    if (match) return match.id
  }

  const byWeek = phases.find(
    (phase) => milestone.week >= phase.start_week && milestone.week <= phase.end_week,
  )
  return byWeek?.id ?? null
}

export function resolveSwimLaneId(milestone: Milestone, tracker: TrackerState): string {
  const phases = getTrackerSchedulePhases(tracker)
  return matchMilestoneToPhaseId(milestone, phases) ?? phases[0]?.id ?? milestone.domain
}

export function getMilestoneDisplayWeek(
  milestone: Milestone,
  tracker: TrackerState,
  totalWeeks: number,
): number {
  const phases = getTrackerSchedulePhases(tracker)

  if (!usesCreativeSwimLanes(tracker)) {
    const byId = ACI_MILESTONE_DISPLAY_WEEK[milestone.id]
    if (byId !== undefined) return Math.min(byId, totalWeeks)
  }

  if (milestone.week) {
    return Math.max(1, Math.min(totalWeeks, milestone.week))
  }

  const phaseId = matchMilestoneToPhaseId(milestone, phases)
  if (phaseId) {
    const phase = phases.find((entry) => entry.id === phaseId)
    if (phase) return phase.start_week
  }

  const directPhase = phases.find((entry) => entry.id === milestone.phase)
  if (directPhase) return directPhase.start_week

  return Math.max(1, Math.min(totalWeeks, milestone.week || 1))
}

export function resolveFocusWeek(tracker: TrackerState, totalWeeks: number): number {
  for (const milestone of tracker.milestones) {
    const total = milestone.subtasks.length
    const done = milestone.subtasks.filter((subtask) => subtask.done).length
    if (total === 0 || done < total) {
      return getMilestoneDisplayWeek(milestone, tracker, totalWeeks)
    }
  }
  return 1
}

export function getMajorMilestones(
  tracker: TrackerState,
  totalWeeks: number,
): MajorMilestoneMarker[] {
  const fromTracker = tracker.milestones
    .filter((milestone) => milestone.is_key_milestone)
    .map((milestone) => ({
      label: milestone.key_milestone_label || milestone.title,
      week: getMilestoneDisplayWeek(milestone, tracker, totalWeeks),
      color: getMilestoneAccentColor(milestone),
    }))

  if (fromTracker.length > 0) {
    return fromTracker.filter((marker) => marker.week <= totalWeeks)
  }

  if (usesCreativeSwimLanes(tracker)) return []

  return ACI_MAJOR_MILESTONES.filter((marker) => marker.week <= totalWeeks)
}

export function resolveQaHubPlacement(tracker: TrackerState, totalWeeks: number): {
  laneId: string
  week: number
} {
  const phases = getTrackerSchedulePhases(tracker)
  const qualityPhase = phases.find(
    (phase) =>
      phase.id.includes('quality') ||
      phase.title.toLowerCase().includes('quality') ||
      phase.id.includes('launch_prep') ||
      phase.title.toLowerCase().includes('delivery'),
  )

  return {
    laneId: qualityPhase?.id ?? phases[phases.length - 1]?.id ?? 'quality',
    week: Math.min(totalWeeks, qualityPhase?.start_week ?? phases[phases.length - 1]?.start_week ?? 1),
  }
}

export interface WeekColumn {
  week: number
  label: string
  dateRange: string
}

function formatShortDate(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
}

export function buildWeekColumns(startDateIso: string, totalWeeks: number): WeekColumn[] {
  const start = new Date(startDateIso + 'T00:00:00Z')
  return Array.from({ length: totalWeeks }, (_, index) => {
    const week = index + 1
    const weekStart = new Date(start)
    weekStart.setUTCDate(start.getUTCDate() + index * 7)
    const weekEnd = new Date(weekStart)
    weekEnd.setUTCDate(weekStart.getUTCDate() + 6)
    return {
      week,
      label: `W${week}`,
      dateRange: `${formatShortDate(weekStart)} – ${formatShortDate(weekEnd)}`,
    }
  })
}

/** Fractional week index from project start (1.0 = start of week 1). */
export function getNowWeekFraction(tracker: TrackerState, totalWeeks: number): number {
  const start = new Date(tracker.project.start_date + 'T00:00:00Z')
  const now = new Date()
  const diffMs = now.getTime() - start.getTime()
  if (diffMs < 0) return 1
  const fractional = diffMs / (7 * 86400000) + 1
  return Math.max(1, Math.min(totalWeeks + 0.99, fractional))
}

export function formatNowDateLabel(): string {
  return new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}
