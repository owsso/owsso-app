import { buildTrackerFromTemplate } from './helpers.js'
import type { PipelineTemplate, TemplateBuildInput } from './types.js'

export const BRAND_MOTION_WEBSITE_PHASES = [
  { id: 'phase_discovery', title: 'Discovery', color: '#585CF0', start_week: 1, end_week: 1 },
  { id: 'phase_strategy', title: 'Strategy', color: '#8A5CF0', start_week: 2, end_week: 2 },
  { id: 'phase_identity', title: 'Identity', color: '#14B8A6', start_week: 3, end_week: 4 },
  { id: 'phase_website', title: 'Website', color: '#F59E0B', start_week: 5, end_week: 6 },
] as const

const MILESTONES = [
  {
    id: 'discovery',
    title: 'Discovery',
    phase: 'phase_discovery',
    week: 1,
    dependencies: [],
    is_key_milestone: true,
    key_milestone_label: 'Brief locked',
    tasks: [
      { id: 'discovery_001', label: 'Client brief intake & asset collection' },
      {
        id: 'discovery_002',
        label: 'Competitor and category audit',
        agent_target: 'brand-analysis',
        depends_on: ['discovery_001'],
      },
      {
        id: 'discovery_003',
        label: 'Brand assessment report',
        agent_target: 'brand-assessment',
        depends_on: ['discovery_002'],
      },
    ],
  },
  {
    id: 'strategy',
    title: 'Strategy',
    phase: 'phase_strategy',
    week: 2,
    dependencies: ['discovery'],
    is_key_milestone: true,
    key_milestone_label: 'Strategy locked',
    tasks: [
      {
        id: 'strategy_001',
        label: 'Strategic territory exploration',
        agent_target: 'brand-strategy',
        depends_on: ['discovery_003'],
      },
      {
        id: 'strategy_002',
        label: 'Client alignment workshop',
        depends_on: ['strategy_001'],
      },
      {
        id: 'strategy_003',
        label: 'Lock strategic direction',
        depends_on: ['strategy_002'],
      },
    ],
  },
  {
    id: 'identity',
    title: 'Identity',
    phase: 'phase_identity',
    week: 3,
    dependencies: ['strategy'],
    is_key_milestone: true,
    key_milestone_label: 'Identity approved',
    tasks: [
      {
        id: 'identity_001',
        label: 'Visual identity exploration',
        agent_target: 'visual-identity-analysis',
        depends_on: ['strategy_003'],
      },
      {
        id: 'identity_002',
        label: 'Color and typography system',
        agent_target: 'color-theme-analysis',
        depends_on: ['identity_001'],
      },
      {
        id: 'identity_003',
        label: 'Logo lockups and asset kit',
        depends_on: ['identity_002'],
      },
    ],
  },
  {
    id: 'website',
    title: 'Website',
    phase: 'phase_website',
    week: 5,
    dependencies: ['identity'],
    is_key_milestone: true,
    key_milestone_label: 'Site launched',
    tasks: [
      {
        id: 'website_001',
        label: 'Site IA and wireframes',
        agent_target: 'to-prd',
        depends_on: ['identity_003'],
      },
      {
        id: 'website_002',
        label: 'Design and interactive prototype',
        agent_target: 'prototype',
        depends_on: ['website_001'],
      },
      {
        id: 'website_003',
        label: 'Build, QA, and launch handoff',
        agent_target: 'handoff',
        depends_on: ['website_002'],
      },
    ],
  },
] 

export function buildBrandMotionWebsiteTracker(input: TemplateBuildInput) {
  return buildTrackerFromTemplate(
    [...BRAND_MOTION_WEBSITE_PHASES],
    MILESTONES.map((m) => ({
      id: m.id,
      title: m.title,
      phase: m.phase,
      week: m.week,
      dependencies: [...(m.dependencies ?? [])],
      is_key_milestone: m.is_key_milestone,
      key_milestone_label: m.key_milestone_label,
      tasks: m.tasks.map((t) => ({
        ...t,
        depends_on: t.depends_on ? [...t.depends_on] : [],
      })),
    })),
    input,
  )
}

export const brandMotionWebsiteV1: PipelineTemplate = {
  id: 'brandMotionWebsite.v1',
  version: 1,
  displayName: 'Brand + Motion + Website',
  phases: [...BRAND_MOTION_WEBSITE_PHASES],
  milestones: MILESTONES.map((m) => ({
    id: m.id,
    title: m.title,
    phase: m.phase,
    week: m.week,
    dependencies: [...(m.dependencies ?? [])],
    is_key_milestone: m.is_key_milestone,
    key_milestone_label: m.key_milestone_label,
    tasks: m.tasks.map((t) => ({
      ...t,
      depends_on: t.depends_on ? [...t.depends_on] : [],
    })),
  })),
  build: buildBrandMotionWebsiteTracker,
}
