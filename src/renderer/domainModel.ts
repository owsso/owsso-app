import type { Milestone, QAGroup, ReviewSession, SchedulePhase, TrackerState } from '../main/parser'
import { DOMAIN_COLORS, getColor } from './palette'

export type DisplayDomain = string

export interface DomainLane {
  id: string
  label: string
  color: string
  description: string
}

const DEFAULT_DOMAIN_LANES: DomainLane[] = [
  {
    id: 'foundation',
    label: 'Foundation',
    get color() { return getColor('--domain-foundation') },
    description: 'Schema, scope migration, multi-LLM infra, async job queue',
  },
  {
    id: 'product_engines',
    label: 'Product Engines',
    get color() { return getColor('--domain-product-engines') },
    description: 'Scoring, catalog intelligence, autopilot, attribution',
  },
  {
    id: 'merchant_facing',
    label: 'Merchant-facing',
    get color() { return getColor('--domain-merchant-facing') },
    description: 'Admin UI, onboarding, dashboards, marketing landing',
  },
  {
    id: 'ship_and_operate',
    label: 'Ship & Operate',
    get color() { return getColor('--domain-ship-operate') },
    description: 'Quality, security, compliance, launch, post-launch iteration',
  },
]

/** Build swim-lane lanes from tracker `schedule.phases` when present (IMP-0-14). */
export function lanesFromTracker(tracker?: Pick<TrackerState, 'schedule'> | null): DomainLane[] {
  const phases = tracker?.schedule?.phases
  if (!phases?.length) return DEFAULT_DOMAIN_LANES

  return phases.map((phase: SchedulePhase) => ({
    id: phase.id,
    label: phase.title,
    color: phase.color,
    description: phase.title,
  }))
}

export function getDomainLanes(tracker?: Pick<TrackerState, 'schedule'> | null): DomainLane[] {
  return lanesFromTracker(tracker)
}

/** @deprecated use getDomainLanes(tracker) — kept for callers without tracker context */
export const DOMAIN_LANES: DomainLane[] = DEFAULT_DOMAIN_LANES

const DOMAIN_COLOR_MAP: Record<string, string> = DOMAIN_COLORS

// Phase-ID → lane-ID mapping. Mirrors the 8 phases in `schedule.phases` on the
// tracker and the lane each phase primarily belongs to. Used as the second-pass
// resolver when `milestone.domain` doesn't directly match a lane ID.
const PHASE_TO_LANE: Record<string, DisplayDomain> = {
  phase_0_prep: 'foundation',
  phase_1_foundation: 'foundation',
  phase_2_backend_core: 'product_engines',
  phase_3_frontend: 'merchant_facing',
  phase_4_ux_polish: 'merchant_facing',
  phase_5_quality: 'ship_and_operate',
  phase_6_launch: 'ship_and_operate',
  phase_7_post_launch: 'ship_and_operate',
}

// Milestone-ID → lane-ID overrides. M1-M10 hand-placed per ROADMAP.md.
const MILESTONE_TO_LANE: Record<string, DisplayDomain> = {
  m1_purge_and_foundation_reset: 'foundation',
  m2_multi_llm_and_async_infra: 'foundation',
  m3_scoring_engine: 'product_engines',
  m4_catalog_intelligence_engine: 'product_engines',
  m5_autopilot_and_guard: 'product_engines',
  m6_attribution_pipeline: 'product_engines',
  m7_merchant_surfaces: 'merchant_facing',
  m8_ux_polish_and_marketing: 'merchant_facing',
  m9_quality_security_compliance: 'ship_and_operate',
  m10_launch_and_post_launch: 'ship_and_operate',
}

export function normalizeMilestoneDomain(milestone: Milestone, tracker?: Pick<TrackerState, 'schedule'> | null): DisplayDomain {
  const laneIds = new Set(getDomainLanes(tracker).map((l) => l.id))

  // 1. Direct milestone-ID lookup (fast path for the 10 seeded milestones).
  const byId = MILESTONE_TO_LANE[milestone.id]
  if (byId) return byId

  // 2. Direct lane-ID match on `milestone.domain`.
  if (laneIds.has(milestone.domain)) {
    return milestone.domain
  }

  // 3. Phase-ID fallback (lets the parser emit raw phase IDs without explicit lane).
  const byPhase = PHASE_TO_LANE[milestone.phase]
  if (byPhase) return byPhase

  // 4. First tracker phase lane, else ship_and_operate
  const firstLane = getDomainLanes(tracker)[0]?.id
  return firstLane ?? 'ship_and_operate'
}

export function getDisplayDomainMeta(milestone: Milestone, tracker?: Pick<TrackerState, 'schedule'> | null): DomainLane {
  const normalized = normalizeMilestoneDomain(milestone, tracker)
  return getDomainLanes(tracker).find((lane) => lane.id === normalized) || getDomainLanes(tracker)[0]!
}

export function getMilestoneAccentColor(milestone: Milestone, tracker?: Pick<TrackerState, 'schedule'> | null): string {
  return DOMAIN_COLOR_MAP[milestone.domain] || getDisplayDomainMeta(milestone, tracker).color
}

export function normalizeReviewSessionDomain(session: ReviewSession): DisplayDomain {
  const title = session.title.toLowerCase()

  if (
    title.includes('schema') ||
    title.includes('migration') ||
    title.includes('scope') ||
    title.includes('billing') ||
    title.includes('llm client') ||
    title.includes('queue')
  ) return 'foundation'

  if (
    title.includes('scoring') ||
    title.includes('index') ||
    title.includes('readiness') ||
    title.includes('visibility') ||
    title.includes('autopilot') ||
    title.includes('guard') ||
    title.includes('attribution') ||
    title.includes('catalog') ||
    title.includes('fix executor') ||
    title.includes('mention')
  ) return 'product_engines'

  if (
    title.includes('dashboard') ||
    title.includes('onboarding') ||
    title.includes('gap list') ||
    title.includes('fix preview') ||
    title.includes('settings') ||
    title.includes('landing') ||
    title.includes('marketing') ||
    title.includes('ui polish') ||
    title.includes('ux polish') ||
    title.includes('polaris')
  ) return 'merchant_facing'

  if (
    title.includes('shopify review') ||
    title.includes('submission') ||
    title.includes('compliance') ||
    title.includes('privacy') ||
    title.includes('dpa') ||
    title.includes('security') ||
    title.includes('e2e') ||
    title.includes('quality') ||
    title.includes('diagnostic') ||
    title.includes('launch') ||
    title.includes('observability')
  ) return 'ship_and_operate'

  if (session.lane === 'ui' || session.lane === 'ux') return 'merchant_facing'
  return 'ship_and_operate'
}

export function normalizeQAGroupDomain(group: QAGroup): DisplayDomain {
  const name = group.name.toLowerCase()

  if (
    name.includes('schema') ||
    name.includes('migration') ||
    name.includes('billing') ||
    name.includes('llm')
  ) return 'foundation'

  if (
    name.includes('scoring') ||
    name.includes('autopilot') ||
    name.includes('attribution') ||
    name.includes('catalog') ||
    name.includes('mention')
  ) return 'product_engines'

  if (
    name.includes('dashboard') ||
    name.includes('onboarding') ||
    name.includes('gap') ||
    name.includes('fix preview') ||
    name.includes('landing')
  ) return 'merchant_facing'

  return 'ship_and_operate'
}

export function getDomainLane(domain: DisplayDomain, tracker?: Pick<TrackerState, 'schedule'> | null): DomainLane {
  return getDomainLanes(tracker).find((lane) => lane.id === domain) || getDomainLanes(tracker)[0]!
}
