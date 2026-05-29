import { loadCanonicalAgentRoster } from '../src/main/canonical-agents.js'
import { calculateCurrentWeek, type Milestone, type Subtask, type TrackerState } from '../src/main/parser.js'
import { QA_SEED } from '../mcp-server/src/qa-seed.js'
import type { TemplateBuildInput, TemplateMilestoneDef, TemplatePhase, TemplateTaskDef } from './types.js'

function defaultSubtask(def: TemplateTaskDef): Subtask {
  const agentTarget = def.agent_target ?? null
  return {
    id: def.id,
    label: def.label,
    status: 'todo',
    done: false,
    assignee: null,
    blocked_by: null,
    blocked_reason: null,
    completed_at: null,
    completed_by: null,
    priority: def.priority ?? 'P1',
    notes: null,
    prompt: null,
    context_files: [],
    reference_docs: [],
    acceptance_criteria: [],
    constraints: [],
    depends_on: def.depends_on ?? [],
    agent_target: agentTarget,
    execution_mode: def.execution_mode ?? (agentTarget ? 'agent' : 'human'),
    last_run_id: null,
    pipeline: null,
    complexity: def.complexity ?? 'medium',
  }
}

function milestoneFromDef(def: TemplateMilestoneDef, startDate: string): Milestone {
  const weekOffset = Math.max(0, def.week - 1)
  const plannedStart = addDays(startDate, weekOffset * 7)
  const plannedEnd = addDays(startDate, weekOffset * 7 + 6)

  return {
    id: def.id,
    title: def.title,
    domain: def.phase,
    week: def.week,
    phase: def.phase,
    planned_start: plannedStart,
    planned_end: plannedEnd,
    actual_start: null,
    actual_end: null,
    drift_days: 0,
    is_key_milestone: def.is_key_milestone ?? false,
    key_milestone_label: def.key_milestone_label ?? null,
    subtasks: def.tasks.map(defaultSubtask),
    dependencies: def.dependencies ?? [],
    notes: [],
  }
}

function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export function buildTrackerFromTemplate(
  phases: TemplatePhase[],
  milestones: TemplateMilestoneDef[],
  input: TemplateBuildInput,
): TrackerState {
  const startDate = input.startDate ?? new Date().toISOString().slice(0, 10)
  const targetSubmitDate =
    input.targetSubmitDate ?? addDays(startDate, Math.max(...phases.map((p) => p.end_week)) * 7)

  const builtMilestones = milestones.map((m) => milestoneFromDef(m, startDate))
  const totalSubtasks = builtMilestones.reduce((sum, m) => sum + m.subtasks.length, 0)

  return {
    project: {
      name: input.projectName,
      start_date: startDate,
      target_submit_date: targetSubmitDate,
      current_week: calculateCurrentWeek(),
      schedule_status: 'on_track',
      overall_progress: 0,
    },
    milestones: builtMilestones,
    submission_checklist: { categories: [] },
    agents: loadCanonicalAgentRoster(),
    agent_log: [],
    schedule: { phases },
    review_sessions: [],
    qa: QA_SEED,
  }
}
