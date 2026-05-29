/**
 * Shared helpers for design-data seeding — dates, checklists, logs, subtask prompts.
 */

export const OPERATOR = 'owsso'

const TAG_POOL = ['WRITE', 'CHECKLIST', 'COMMIT', 'SCHEDULE', 'ALERT', 'NOTE']

const LOG_TEMPLATES = [
  { action: 'complete_task', description: 'Marked task complete after review', tags: ['WRITE'] },
  { action: 'start_task', description: 'Started work on assigned task', tags: ['WRITE'] },
  { action: 'update_checklist', description: 'Checked off submission item', tags: ['CHECKLIST'] },
  { action: 'commit', description: 'Committed tracker changes to Drive', tags: ['COMMIT'] },
  { action: 'schedule', description: 'Updated milestone schedule', tags: ['SCHEDULE'] },
  { action: 'alert', description: 'Blocked task flagged for operator', tags: ['ALERT'] },
  { action: 'note', description: 'Left note on task context', tags: ['NOTE'] },
  { action: 'prepare', description: 'Prepared agent prompt for execution', tags: ['WRITE'] },
  { action: 'review', description: 'Moved task to review column', tags: ['WRITE'] },
]

const PROMPT_BY_AGENT = {
  'brand-assessment': 'Run a full brand assessment using client brief and competitor set. Output structured report in _agent/briefs/.',
  'brand-strategy': 'Synthesize assessment into three distinct strategic territories with rationale and visual mood references.',
  'brand-analysis': 'Audit existing brand touchpoints and category positioning. Flag gaps vs. competitors.',
  'visual-identity-analysis': 'Explore visual territories aligned to locked strategy. Deliver logo directions and color/type stacks.',
  'color-theme-analysis': 'Define accessible color system with primary, secondary, and semantic tokens for digital + print.',
  'presentation-expert': 'Build client-facing deck with narrative arc, territory boards, and next-step recommendations.',
  'prototype': 'Draft interactive prototype or motion storyboard from approved story beats.',
  'handoff': 'Package deliverables, write handoff doc, and archive assets to client folder structure.',
  'to-prd': 'Convert strategy notes into structured PRD with scope, milestones, and acceptance criteria.',
  'creative-pricing': 'Draft three pricing tiers aligned to scope options for client proposal.',
  'proposal-writer': 'Write follow-up proposal PDF from pitch feedback and agreed scope.',
  'feedback-dissector': 'Parse client feedback into actionable task updates and revision log.',
  'invoice-tracker': 'Generate final invoice line items from milestone completion state.',
  'image-to-prompt': 'Convert reference boards into reusable prompt library for asset generation.',
}

/** ISO timestamp N days ago at a given hour (for calendar spread). */
export function daysAgo(days, hour = 14, minute = 30) {
  const d = new Date()
  d.setDate(d.getDate() - days)
  d.setHours(hour, minute, 0, 0)
  return d.toISOString()
}

/** Collect all subtasks flat with milestone context. */
export function flattenSubtasks(state) {
  const out = []
  for (const m of state.milestones) {
    for (const t of m.subtasks) {
      out.push({ milestone: m, task: t })
    }
  }
  return out
}

/** Apply task status overrides from profile config (explicit IDs or ratio-based). */
export function applyTaskStatuses(state, profile) {
  const flat = flattenSubtasks(state)

  if (profile.progressRatio != null && !profile.doneTaskIds?.length) {
    autoAssignByRatio(flat, profile)
  } else {
    applyExplicitStatuses(state, profile)
  }

  let total = 0
  let done = 0
  for (const milestone of state.milestones) {
    for (const task of milestone.subtasks) {
      total++
      if (task.done) done++
      enrichSubtaskFields(task, milestone)
    }
  }

  state.project.overall_progress = total > 0 ? parseFloat((done / total).toFixed(4)) : 0
  return { total, done }
}

function autoAssignByRatio(flat, profile) {
  const ratio = profile.progressRatio ?? 0.3
  const inProgressCount = profile.inProgressCount ?? 2
  const reviewCount = profile.reviewCount ?? 1
  const blockedCount = profile.blockedCount ?? 0
  const owssoEvery = profile.owssoEvery ?? 4

  const doneCount = Math.floor(flat.length * ratio)
  let idx = 0

  for (; idx < doneCount && idx < flat.length; idx++) {
    const { task } = flat[idx]
    task.status = 'done'
    task.done = true
    task.completed_at = daysAgo(21 - idx)
    task.completed_by = task.agent_target || OPERATOR
  }

  for (let b = 0; b < blockedCount && idx < flat.length; b++, idx++) {
    const { task } = flat[idx]
    task.status = 'blocked'
    task.done = false
    task.blocked_by = 'dependency'
    task.blocked_reason = profile.blockedReason || 'Waiting on client approval'
  }

  for (let r = 0; r < reviewCount && idx < flat.length; r++, idx++) {
    const { task } = flat[idx]
    task.status = 'review'
    task.done = false
  }

  for (let p = 0; p < inProgressCount && idx < flat.length; p++, idx++) {
    const { task } = flat[idx]
    task.status = 'in_progress'
    task.done = false
  }

  flat.forEach(({ task }, i) => {
    if (i % owssoEvery === 0) task.assignee = OPERATOR
  })
}

function applyExplicitStatuses(state, profile) {
  const doneSet = new Set(profile.doneTaskIds || [])
  const inProgressSet = new Set(profile.inProgressIds || [])
  const reviewSet = new Set(profile.reviewTaskIds || [])
  const blockedSet = new Set(profile.blockedTaskIds || [])
  const owssoSet = new Set(profile.owssoTasks || [])
  const completedDates = profile.completedDateOffsets || {}

  for (const milestone of state.milestones) {
    for (const task of milestone.subtasks) {
      const dayOffset = completedDates[task.id]

      if (blockedSet.has(task.id)) {
        task.status = 'blocked'
        task.done = false
        task.blocked_by = profile.blockedBy?.[task.id] || 'dependency'
        task.blocked_reason = profile.blockedReasons?.[task.id] || 'Waiting on client approval'
      } else if (doneSet.has(task.id)) {
        task.status = 'done'
        task.done = true
        task.completed_at = dayOffset != null ? daysAgo(dayOffset) : daysAgo(7)
        task.completed_by = task.agent_target || OPERATOR
      } else if (reviewSet.has(task.id)) {
        task.status = 'review'
        task.done = false
      } else if (inProgressSet.has(task.id)) {
        task.status = 'in_progress'
        task.done = false
      } else {
        task.status = task.status || 'todo'
        task.done = false
      }

      if (owssoSet.has(task.id)) task.assignee = OPERATOR
    }
  }
}

function enrichSubtaskFields(task, milestone) {
  if (task.agent_target && PROMPT_BY_AGENT[task.agent_target]) {
    task.prompt = PROMPT_BY_AGENT[task.agent_target]
    task.prepared = task.status === 'in_progress' || task.status === 'review'
    task.context_files = [
      'docs/manifesto.md',
      'docs/roadmap.md',
      `_agent/briefs/${milestone.id}_context.md`,
    ]
    task.reference_docs = ['docs/submission-checklist.md']
    task.acceptance_criteria = [
      'Output saved under _agent/ with clear filenames',
      'Operator can review without opening external tools',
      'Linked checklist items updated when applicable',
    ]
    task.pipeline = task.agent_target
    if (!task.complexity) task.complexity = 'medium'
  }

  if (task.status === 'blocked') {
    task.constraints = ['Do not proceed until blocker resolved']
  }
}

/** Build submission_checklist from template rows. */
export function buildChecklist(categories, milestoneIds) {
  const idSet = new Set(milestoneIds)
  const defaultLink = milestoneIds[0] || null

  return {
    categories: categories.map((cat, ci) => ({
      id: cat.id,
      title: cat.title,
      risk_level: cat.risk_level || 'normal',
      target_week: cat.target_week ?? ci + 1,
      items: cat.items.map((item, ii) => ({
        id: `${cat.id}_${String(ii + 1).padStart(3, '0')}`,
        label: item.label,
        done: Boolean(item.done),
        linked_milestone: idSet.has(item.linked) ? item.linked : defaultLink,
        completed_at: item.done ? daysAgo(item.doneDaysAgo ?? 5) : null,
        completed_by: item.done ? OPERATOR : null,
      })),
    })),
  }
}

/** Generate agent_log entries spread across recent days. */
export function buildAgentLog(profile, flatTasks) {
  const custom = profile.log || []
  const count = profile.logCount ?? 20
  const entries = []

  for (let i = 0; i < custom.length; i++) {
    const e = custom[i]
    entries.push({
      id: `log_seed_${profile.slug}_${i}`,
      timestamp: daysAgo(e.daysAgo ?? i, 10 + (i % 8), (i * 7) % 60),
      agent_id: e.agent || OPERATOR,
      action: e.action,
      target_id: e.target,
      description: e.description,
      tags: e.tags || (e.agent ? ['WRITE'] : ['NOTE']),
    })
  }

  const taskPool = flatTasks.filter(({ task }) => task.agent_target || task.assignee === OPERATOR)
  let idx = custom.length
  while (entries.length < count && taskPool.length > 0) {
    const { task } = taskPool[idx % taskPool.length]
    const tpl = LOG_TEMPLATES[idx % LOG_TEMPLATES.length]
    entries.push({
      id: `log_seed_${profile.slug}_${idx}`,
      timestamp: daysAgo(Math.floor(idx / 3) + 1, 9 + (idx % 10), (idx * 11) % 60),
      agent_id: task.agent_target || OPERATOR,
      action: tpl.action,
      target_id: task.id,
      description: `${tpl.description}: ${task.label.slice(0, 60)}`,
      tags: tpl.tags,
    })
    idx++
  }

  return entries.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
}

/** Set agent activity fields for connected-agents panel. */
export function activateAgents(state, activeAgentIds = []) {
  if (!state.agents) return

  for (const agent of state.agents) {
    if (agent.id === 'luqman') {
      agent.id = OPERATOR
      agent.name = OPERATOR
    }
  }

  if (!state.agents.some((a) => a.id === OPERATOR)) {
    state.agents.unshift({
      id: OPERATOR,
      name: OPERATOR,
      type: 'human',
      color: '#585CF0',
      status: 'active',
      permissions: ['read', 'write'],
      last_action_at: daysAgo(0, 11, 0),
      session_action_count: 12,
    })
  }

  const active = new Set(activeAgentIds.length ? activeAgentIds : [OPERATOR, 'brand-assessment', 'visual-identity-analysis'])
  for (const agent of state.agents) {
    if (active.has(agent.id)) {
      agent.status = 'active'
      agent.last_action_at = daysAgo(Math.floor(Math.random() * 2), 10 + Math.floor(Math.random() * 8), 0)
      agent.session_action_count = 3 + Math.floor(Math.random() * 15)
    }
  }
}

/** Milestone audit rings for swim lane. */
export function applyMilestoneAudits(state, audits = {}) {
  for (const milestone of state.milestones) {
    const verdict = audits[milestone.id]
    if (!verdict) continue
    milestone.audit = {
      verdict,
      findings: verdict === 'pass'
        ? []
        : [{
            severity: verdict === 'fail' ? 'major' : 'minor',
            category: 'coherence',
            description: 'Minor gaps noted in deliverable completeness',
            evidence: `_agent/audits/${milestone.id}.md`,
            remediation: 'Address before client review',
          }],
      audited_at: daysAgo(3),
      report_path: `_agent/audits/${milestone.id}_report.md`,
      state_doc_path: `_agent/audits/${milestone.id}_state.md`,
      checklist_items_updated: verdict === 'pass' ? 0 : 2,
    }
  }
}

/** Milestone timing metadata. */
export function applyMilestoneTiming(state, profile) {
  const startDate = profile.startDate || state.project.start_date
  if (profile.currentWeek) state.project.current_week = profile.currentWeek
  if (profile.scheduleStatus) state.project.schedule_status = profile.scheduleStatus
  if (profile.startDate) state.project.start_date = profile.startDate
  if (profile.targetDate) state.project.target_submit_date = profile.targetDate

  for (const milestone of state.milestones) {
    const week = milestone.week || 1
    if (week < (profile.currentWeek || 1)) {
      milestone.actual_start = milestone.actual_start || startDate
      if (milestone.subtasks.every((t) => t.done)) {
        milestone.actual_end = milestone.planned_end
        milestone.drift_days = week % 3 === 0 ? 2 : 0
      }
    }
    if (profile.keyMilestones?.includes(milestone.id)) {
      milestone.is_key_milestone = true
      milestone.key_milestone_label = profile.keyLabels?.[milestone.id] || `${milestone.title} Gate`
    }
  }
}

export const CREATIVE_PHASES = [
  { id: 'phase_discovery', title: 'Discovery', color: '#585CF0', start_week: 1, end_week: 1 },
  { id: 'phase_strategy', title: 'Strategy', color: '#8A5CF0', start_week: 2, end_week: 2 },
  { id: 'phase_identity', title: 'Identity', color: '#14B8A6', start_week: 3, end_week: 4 },
  { id: 'phase_delivery', title: 'Delivery', color: '#F59E0B', start_week: 5, end_week: 6 },
]

export const CODE_PHASES = [
  { id: 'phase_0_prep', title: 'Prep', color: '#2A2A34', start_week: 1, end_week: 1 },
  { id: 'phase_1_foundation', title: 'Foundation', color: '#585CF0', start_week: 2, end_week: 2 },
  { id: 'phase_2_backend_core', title: 'Backend Core', color: '#14B8A6', start_week: 3, end_week: 4 },
  { id: 'phase_3_frontend', title: 'Frontend', color: '#5B6EE8', start_week: 5, end_week: 6 },
  { id: 'phase_4_ux_polish', title: 'UX Polish', color: '#8A5CF0', start_week: 7, end_week: 7 },
  { id: 'phase_5_quality', title: 'Quality', color: '#F59E0B', start_week: 8, end_week: 8 },
  { id: 'phase_6_launch', title: 'Launch', color: '#F7C948', start_week: 9, end_week: 9 },
  { id: 'phase_7_post_launch', title: 'Post-launch', color: '#22C55E', start_week: 10, end_week: 10 },
]

export function applySchedule(state, kind = 'creative') {
  state.schedule = { phases: kind === 'code' ? CODE_PHASES : CREATIVE_PHASES }
}

/** Full enrich pass for one tracker state. */
export function enrichTrackerState(state, profile) {
  state.project.name = profile.displayName
  applyMilestoneTiming(state, profile)
  applySchedule(state, profile.scheduleKind || 'creative')

  const flat = flattenSubtasks(state)
  applyTaskStatuses(state, profile)

  if (profile.checklist) {
    const milestoneIds = state.milestones.map((m) => m.id)
    state.submission_checklist = buildChecklist(profile.checklist, milestoneIds)
  }

  if (profile.milestoneAudits) {
    applyMilestoneAudits(state, profile.milestoneAudits)
  }

  activateAgents(state, profile.activeAgents)
  state.agent_log = buildAgentLog(profile, flat)

  return state
}
