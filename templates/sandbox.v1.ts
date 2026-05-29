import { buildTrackerFromTemplate } from './helpers.js'
import type { PipelineTemplate, TemplateBuildInput } from './types.js'

export const SANDBOX_PHASES = [
  { id: 'phase_discovery', title: 'Discovery', color: '#585CF0', start_week: 1, end_week: 1 },
  { id: 'phase_strategy', title: 'Strategy', color: '#8A5CF0', start_week: 2, end_week: 2 },
] as const

const MILESTONES = [
  {
    id: 'sandbox_bootstrap',
    title: 'Bootstrap',
    phase: 'phase_discovery',
    week: 1,
    dependencies: [],
    tasks: [
      { id: 'sandbox_bootstrap_001', label: 'Mirror sandbox folder structure' },
      {
        id: 'sandbox_bootstrap_002',
        label: 'Link demo partition and tracker path',
        depends_on: ['sandbox_bootstrap_001'],
      },
    ],
  },
  {
    id: 'sandbox_experiments',
    title: 'Experiments',
    phase: 'phase_strategy',
    week: 2,
    dependencies: ['sandbox_bootstrap'],
    tasks: [
      {
        id: 'experiments_002',
        label: 'Try agent task in demo partition',
        agent_target: 'codex',
        execution_mode: 'agent' as const,
        depends_on: ['sandbox_bootstrap_002'],
      },
      {
        id: 'experiments_003',
        label: 'Validate MCP write isolation',
        depends_on: ['experiments_002'],
      },
    ],
  },
] 

export function buildSandboxTracker(input: TemplateBuildInput) {
  return buildTrackerFromTemplate(
    [...SANDBOX_PHASES],
    MILESTONES.map((m) => ({
      id: m.id,
      title: m.title,
      phase: m.phase,
      week: m.week,
      dependencies: [...(m.dependencies ?? [])],
      tasks: m.tasks.map((t) => ({
        ...t,
        depends_on: t.depends_on ? [...t.depends_on] : [],
      })),
    })),
    input,
  )
}

export const sandboxV1: PipelineTemplate = {
  id: 'sandbox.v1',
  version: 1,
  displayName: 'Personal Sandbox',
  phases: [...SANDBOX_PHASES],
  milestones: MILESTONES.map((m) => ({
    id: m.id,
    title: m.title,
    phase: m.phase,
    week: m.week,
    dependencies: [...(m.dependencies ?? [])],
    tasks: m.tasks.map((t) => ({
      ...t,
      depends_on: t.depends_on ? [...t.depends_on] : [],
    })),
  })),
  build: buildSandboxTracker,
}
