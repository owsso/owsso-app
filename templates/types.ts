import type { Milestone, Subtask, TrackerState } from '../src/main/parser.js'

export interface TemplatePhase {
  id: string
  title: string
  color: string
  start_week: number
  end_week: number
}

export interface TemplateTaskDef {
  id: string
  label: string
  agent_target?: string | null
  execution_mode?: Subtask['execution_mode']
  depends_on?: string[]
  priority?: string
  complexity?: Subtask['complexity']
}

export interface TemplateMilestoneDef {
  id: string
  title: string
  phase: string
  week: number
  dependencies?: string[]
  is_key_milestone?: boolean
  key_milestone_label?: string | null
  tasks: TemplateTaskDef[]
}

export interface TemplateBuildInput {
  projectName: string
  startDate?: string
  targetSubmitDate?: string
}

export interface PipelineTemplate {
  id: string
  version: 1
  displayName: string
  phases: TemplatePhase[]
  milestones: TemplateMilestoneDef[]
  build: (input: TemplateBuildInput) => TrackerState
}

export type { Milestone, Subtask, TrackerState }
