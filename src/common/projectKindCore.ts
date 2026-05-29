export type ProjectKind = 'creative' | 'code' | 'mixed' | 'general'

const CREATIVE_DOMAINS = new Set([
  'brand',
  'motion',
  'identity',
  'strategy',
  'ux',
  'creative',
  'delivery',
  'discovery',
])

const CODE_DOMAINS = new Set([
  'foundation',
  'backend',
  'frontend',
  'product_engines',
  'merchant_facing',
  'ship_and_operate',
  'data',
  'compliance',
  'quality',
  'launch',
  'launch_gtm',
  'testing',
  'performance',
])

type MilestoneLike = {
  domain?: string
  subtasks?: Array<{
    agent_target?: string | null
    execution_mode?: string
    audit_results?: unknown
  }>
}

type TrackerLike = {
  milestones?: MilestoneLike[]
  qa?: { groups?: unknown[] }
}

function isAgentTask(subtask: NonNullable<MilestoneLike['subtasks']>[number]): boolean {
  return Boolean(
    subtask.agent_target ||
      subtask.execution_mode === 'agent' ||
      subtask.execution_mode === 'pair'
  )
}

function countProjectKindSignals(tracker: TrackerLike): { creative: number; code: number } {
  let creative = 0
  let code = 0

  for (const milestone of tracker.milestones ?? []) {
    const domain = milestone.domain?.toLowerCase() ?? ''
    if (CREATIVE_DOMAINS.has(domain)) creative++
    if (CODE_DOMAINS.has(domain)) code++

    for (const subtask of milestone.subtasks ?? []) {
      if (subtask.agent_target) creative++
      if (isAgentTask(subtask) && !subtask.agent_target) code++
      if (subtask.audit_results) code++
    }
  }

  if ((tracker.qa?.groups?.length ?? 0) > 0) code++

  return { creative, code }
}

/** Tags to show in UI — mixed projects get CREATIVE + CODE, not a single MIXED pill. */
export function getProjectKindTagsFromTracker(tracker: TrackerLike | null): ProjectKind[] {
  if (!tracker) return ['general']

  const { creative, code } = countProjectKindSignals(tracker)
  const tags: ProjectKind[] = []
  if (creative > 0) tags.push('creative')
  if (code > 0) tags.push('code')
  if (tags.length === 0) tags.push('general')
  return tags
}
