#!/usr/bin/env node
/**
 * Seed all Owsso OS demo projects with maximum design data for UI work.
 * Usage: npm run seed:design
 */
import { readFileSync, writeFileSync, existsSync } from 'fs'
import { join, resolve } from 'path'
import { spawnSync } from 'child_process'
import { enrichTrackerState } from './lib/design-enrich.mjs'
import {
  applyQAAndReviews,
  HELIO_REVIEW_CONFIG,
  NORTHWIND_REVIEW_CONFIG,
} from './lib/owsso-qa-seed.mjs'

const ROOT = resolve(import.meta.dirname, '..')
const PROJECTS_ROOT = process.env.OWSSO_PROJECTS_ROOT
  || 'h:\\My Drive\\owsso\\-   owsso-os\\03-Projects'

const CREATIVE_CHECKLIST = (links) => [
  {
    id: 'discovery',
    title: 'Discovery',
    target_week: 1,
    items: [
      { label: 'Raw sources folder populated', done: true, linked: links[0], doneDaysAgo: 18 },
      { label: 'Assessment report signed off', done: true, linked: links[0], doneDaysAgo: 14 },
      { label: 'Client feedback logged', done: false, linked: links[0] },
    ],
  },
  {
    id: 'strategy',
    title: 'Strategy',
    target_week: 2,
    items: [
      { label: 'Three directions documented', done: true, linked: links[1] || links[0], doneDaysAgo: 10 },
      { label: 'Chosen direction in manifesto', done: false, linked: links[1] || links[0] },
    ],
  },
  {
    id: 'identity',
    title: 'Identity',
    target_week: 3,
    items: [
      { label: 'Logo exports (SVG, PNG)', done: false, linked: links[2] || links[1] || links[0] },
      { label: 'Color + type in guidelines', done: false, linked: links[2] || links[1] || links[0] },
    ],
  },
  {
    id: 'delivery',
    title: 'Delivery',
    target_week: 4,
    risk_level: 'critical',
    items: [
      { label: 'Guidelines PDF exported', done: false, linked: links[links.length - 1] },
      { label: 'Client handoff email draft', done: false, linked: links[links.length - 1] },
    ],
  },
]

const CODE_CHECKLIST = (links) => [
  {
    id: 'foundation',
    title: 'Foundation',
    target_week: 1,
    items: [
      { label: 'Electron shell scaffolded', done: true, linked: links[0], doneDaysAgo: 16 },
      { label: 'IPC contract documented', done: true, linked: links[0], doneDaysAgo: 14 },
      { label: 'Workspace config wired', done: true, linked: links[0], doneDaysAgo: 12 },
    ],
  },
  {
    id: 'product',
    title: 'Product Core',
    target_week: 2,
    items: [
      { label: 'Swim lane view complete', done: true, linked: links[1] || links[0], doneDaysAgo: 8 },
      { label: 'Task board drag-and-drop', done: false, linked: links[1] || links[0] },
      { label: 'Agent hub feed populated', done: false, linked: links[1] || links[0] },
    ],
  },
  {
    id: 'quality',
    title: 'Quality',
    target_week: 3,
    items: [
      { label: 'QA matrix written', done: false, linked: links[2] || links[1] },
      { label: 'Audit blockers resolved', done: false, linked: links[2] || links[1] },
    ],
  },
  {
    id: 'ship',
    title: 'Ship',
    target_week: 4,
    items: [
      { label: 'Windows build packages', done: false, linked: links[links.length - 1] },
      { label: 'Client handoff doc', done: false, linked: links[links.length - 1] },
    ],
  },
]

const PROJECTS = [
  {
    slug: 'helio',
    path: join(PROJECTS_ROOT, 'Client', '260601-HelioApps-CommandPanel'),
    displayName: 'Helio Apps Command Panel',
    scheduleKind: 'code',
    progressRatio: 0.6,
    inProgressCount: 3,
    reviewCount: 2,
    blockedCount: 2,
    blockedReason: 'Audit findings pending operator review',
    currentWeek: 3,
    scheduleStatus: 'on_track',
    startDate: '2026-04-01',
    targetDate: '2026-06-15',
    logCount: 55,
    qaLevel: 'full',
    reviewConfig: HELIO_REVIEW_CONFIG,
    checklist: CODE_CHECKLIST(['foundation', 'product_core', 'quality', 'ship']),
    milestoneAudits: { foundation: 'pass', product_core: 'pass_with_notes' },
    keyMilestones: ['quality'],
    keyLabels: { quality: 'Quality Gate' },
    activeAgents: ['owsso', 'brand-assessment', 'diagnose', 'prototype'],
    log: [
      { action: 'complete_task', description: 'Electron shell scaffolded', target: 'foundation_001', daysAgo: 14 },
      { action: 'complete_task', description: 'File watcher wired', target: 'foundation_002', daysAgo: 12 },
      { action: 'start_task', description: 'Building swim lane view', target: 'product_core_001', daysAgo: 3, agent: 'prototype' },
      { action: 'alert', description: 'Blocked on audit findings', target: 'quality_002', daysAgo: 1, tags: ['ALERT'] },
    ],
  },
  {
    slug: 'nova',
    path: join(PROJECTS_ROOT, 'Client', '260524-NovaCoffee-Rebrand'),
    displayName: 'Nova Coffee Rebrand',
    scheduleKind: 'creative',
    progressRatio: 0.4,
    inProgressCount: 3,
    reviewCount: 1,
    blockedCount: 1,
    blockedReason: 'Waiting for brand assessment sign-off',
    currentWeek: 2,
    scheduleStatus: 'on_track',
    startDate: '2026-03-15',
    targetDate: '2026-05-24',
    logCount: 28,
    checklist: CREATIVE_CHECKLIST(['discovery', 'strategy', 'identity', 'delivery']),
    milestoneAudits: { discovery: 'pass_with_notes' },
    activeAgents: ['owsso', 'brand-assessment', 'brand-strategy', 'visual-identity-analysis'],
    log: [
      { action: 'complete_task', description: 'Collected client brief and assets', target: 'discovery_001', daysAgo: 16 },
      { action: 'complete_task', description: 'Competitor audit draft saved', target: 'discovery_002', daysAgo: 12 },
      { action: 'start_task', description: 'Running brand assessment', target: 'discovery_003', daysAgo: 2, agent: 'brand-assessment' },
    ],
  },
  {
    slug: 'lumen',
    path: join(PROJECTS_ROOT, 'Client', '260815-LumenTea-MotionPack'),
    displayName: 'Lumen Tea Motion Pack',
    scheduleKind: 'creative',
    progressRatio: 0.5,
    inProgressCount: 2,
    reviewCount: 2,
    blockedCount: 0,
    currentWeek: 3,
    scheduleStatus: 'on_track',
    startDate: '2026-04-10',
    targetDate: '2026-06-01',
    logCount: 30,
    qaLevel: 'mixed',
    reviewConfig: {
      sessions: [{
        id: 'review_motion_ui',
        lane: 'ui',
        title: 'Motion UI Review',
        status: 'in_progress',
        checklistDone: 2,
        checklist: ['Hero loop timing approved', 'Lottie file size under 500KB', 'Social cuts match brand'],
        fixes: [{ label: 'Hero loop 20% too fast', severity: 'major', daysAgo: 2 }],
      }],
    },
    checklist: CREATIVE_CHECKLIST(['discovery', 'identity_lock', 'motion_production', 'delivery']),
    milestoneAudits: { discovery: 'pass', identity_lock: 'pass_with_notes' },
    activeAgents: ['owsso', 'visual-identity-analysis', 'prototype', 'presentation-expert'],
  },
  {
    slug: 'arcadia',
    path: join(PROJECTS_ROOT, 'Client', '260902-Arcadia-StrategyPitch'),
    displayName: 'Arcadia Strategy Pitch',
    scheduleKind: 'creative',
    progressRatio: 0.15,
    inProgressCount: 2,
    reviewCount: 0,
    blockedCount: 0,
    currentWeek: 1,
    scheduleStatus: 'on_track',
    startDate: '2026-05-10',
    targetDate: '2026-05-30',
    logCount: 18,
    checklist: [
      {
        id: 'intake',
        title: 'Intake',
        target_week: 1,
        items: [
          { label: 'RFP parsed and logged', done: true, linked: 'intake', doneDaysAgo: 5 },
          { label: 'Stakeholder map complete', done: false, linked: 'intake' },
        ],
      },
      {
        id: 'pitch',
        title: 'Pitch',
        target_week: 3,
        items: [
          { label: 'Deck outline approved', done: false, linked: 'pitch_build' },
          { label: 'Pricing options attached', done: false, linked: 'pitch_build' },
        ],
      },
    ],
    activeAgents: ['owsso', 'brand-assessment', 'brand-strategy', 'to-prd'],
  },
  {
    slug: 'northwind',
    path: join(PROJECTS_ROOT, 'Client', '260710-Northwind-BrandAndApp'),
    displayName: 'Northwind Brand + App',
    scheduleKind: 'code',
    progressRatio: 0.55,
    inProgressCount: 3,
    reviewCount: 2,
    blockedCount: 1,
    blockedReason: 'Dashboard tap targets below minimum — design review pending',
    currentWeek: 5,
    scheduleStatus: 'at_risk',
    startDate: '2026-02-01',
    targetDate: '2026-07-01',
    logCount: 45,
    qaLevel: 'full',
    reviewConfig: NORTHWIND_REVIEW_CONFIG,
    checklist: [
      ...CREATIVE_CHECKLIST(['brand_foundation', 'identity_system']).slice(0, 2),
      ...CODE_CHECKLIST(['app_foundation', 'product_core', 'quality', 'ship']).slice(2),
    ],
    milestoneAudits: { brand_foundation: 'pass', identity_system: 'pass', app_foundation: 'pass_with_notes' },
    keyMilestones: ['quality', 'ship'],
    activeAgents: ['owsso', 'visual-identity-analysis', 'diagnose', 'prototype'],
  },
  {
    slug: 'atlas',
    path: join(PROJECTS_ROOT, 'Client', '260430-Atlas-DeliverySprint'),
    displayName: 'Atlas Delivery Sprint',
    scheduleKind: 'creative',
    progressRatio: 0.85,
    inProgressCount: 1,
    reviewCount: 1,
    blockedCount: 0,
    currentWeek: 5,
    scheduleStatus: 'on_track',
    startDate: '2026-01-15',
    targetDate: '2026-05-30',
    logCount: 40,
    qaLevel: 'mixed',
    reviewConfig: {
      sessions: [
        {
          id: 'review_delivery',
          lane: 'ui',
          title: 'Delivery Review',
          status: 'done',
          checklistDone: 4,
          checklist: ['Social templates match guidelines', 'Signage specs to vendor', 'Print proofs approved', 'Client sign-off received'],
          checkedDaysAgo: [7, 6, 4, 2],
        },
        {
          id: 'review_closeout',
          lane: 'ux',
          title: 'Closeout Checklist',
          status: 'in_progress',
          checklistDone: 1,
          checklist: ['Guidelines PDF final', 'Case study draft', 'Invoice sent'],
          fixes: [{ label: 'Case study pending client permission', severity: 'minor', daysAgo: 1 }],
        },
      ],
    },
    checklist: CREATIVE_CHECKLIST(['discovery', 'strategy', 'identity', 'delivery', 'closeout']).map((c) => ({
      ...c,
      items: c.items.map((item) => ({ ...item, done: c.id !== 'delivery' && c.id !== 'closeout' ? true : item.done })),
    })),
    milestoneAudits: { discovery: 'pass', strategy: 'pass', identity: 'pass', delivery: 'pass_with_notes' },
    keyMilestones: ['closeout'],
    keyLabels: { closeout: 'Final Sign-off' },
    activeAgents: ['owsso', 'presentation-expert', 'invoice-tracker', 'handoff'],
  },
  {
    slug: 'motion',
    path: join(PROJECTS_ROOT, 'Personal', '260310-MotionReel-Portfolio'),
    displayName: 'Motion Reel Portfolio',
    scheduleKind: 'creative',
    progressRatio: 0.35,
    inProgressCount: 2,
    reviewCount: 1,
    blockedCount: 0,
    currentWeek: 2,
    scheduleStatus: 'on_track',
    startDate: '2026-04-01',
    targetDate: '2026-05-20',
    logCount: 22,
    checklist: CREATIVE_CHECKLIST(['concept', 'production', 'polish_publish']),
    activeAgents: ['owsso', 'prototype', 'color-theme-analysis'],
    log: [
      { action: 'complete_task', description: 'Moodboard exported', target: 'concept_001', daysAgo: 10 },
      { action: 'start_task', description: 'Blocking animatic', target: 'production_001', daysAgo: 2 },
    ],
  },
  {
    slug: 'sidebrand',
    path: join(PROJECTS_ROOT, 'Personal', '260520-SideBrand-Lab'),
    displayName: 'Side Brand Lab',
    scheduleKind: 'creative',
    progressRatio: 0.25,
    inProgressCount: 1,
    reviewCount: 0,
    blockedCount: 0,
    currentWeek: 1,
    scheduleStatus: 'on_track',
    startDate: '2026-05-01',
    targetDate: '2026-06-01',
    logCount: 15,
    checklist: CREATIVE_CHECKLIST(['positioning', 'visual_system']).slice(0, 2),
    activeAgents: ['owsso', 'brand-analysis', 'visual-identity-analysis'],
  },
  {
    slug: 'sandbox',
    path: join(PROJECTS_ROOT, 'Personal', '_sandbox'),
    displayName: 'Personal Sandbox',
    scheduleKind: 'creative',
    doneTaskIds: ['sandbox_bootstrap_001'],
    owssoTasks: ['experiments_002'],
    completedDateOffsets: { sandbox_bootstrap_001: 20 },
    currentWeek: 1,
    scheduleStatus: 'on_track',
    logCount: 8,
    checklist: [{
      id: 'bootstrap',
      title: 'Bootstrap',
      target_week: 1,
      items: [{ label: 'Sandbox structure mirrored', done: true, linked: 'sandbox_bootstrap', doneDaysAgo: 20 }],
    }],
    log: [{ action: 'complete_task', description: 'Sandbox structure mirrored', target: 'sandbox_bootstrap_001', daysAgo: 20 }],
  },
  {
    slug: 'test',
    path: join(PROJECTS_ROOT, '_test'),
    displayName: 'Owsso OS Dev Test',
    scheduleKind: 'code',
    progressRatio: 0.3,
    inProgressCount: 1,
    reviewCount: 0,
    blockedCount: 0,
    currentWeek: 2,
    scheduleStatus: 'on_track',
    logCount: 20,
    qaLevel: 'minimal',
    checklist: CODE_CHECKLIST(['public_profile_bootstrap', 'tracker_and_dashboard']).slice(0, 2),
    log: [{ action: 'complete_task', description: 'Owsso profile bootstrapped', target: 'public_profile_bootstrap_001', daysAgo: 8 }],
  },
]

function parseProject(projectPath) {
  const result = spawnSync(
    'node',
    [
      join(ROOT, 'scripts/parse-markdown.mjs'),
      '--consumer-profile=owsso',
      '--profile=owsso',
      '--tasks-source=docs/roadmap.md',
    ],
    {
      cwd: ROOT,
      env: {
        ...process.env,
        OWSSO_PROJECT_ROOT: projectPath,
        OWSSO_PROFILE: 'owsso',
      },
      stdio: 'pipe',
      shell: true,
    }
  )
  if (result.status !== 0) {
    const err = result.stderr?.toString() || result.stdout?.toString()
    throw new Error(`Parser failed for ${projectPath}: ${err}`)
  }
}

function seedProject(profile) {
  const roadmapPath = join(profile.path, 'docs/roadmap.md')
  if (!existsSync(roadmapPath)) {
    console.warn(`Skip missing roadmap: ${profile.path}`)
    return
  }

  console.log(`\n=== ${profile.displayName} ===`)
  parseProject(profile.path)

  const trackerPath = join(profile.path, 'owsso-tracker.json')
  const state = JSON.parse(readFileSync(trackerPath, 'utf-8'))

  enrichTrackerState(state, profile)
  applyQAAndReviews(state, profile)

  writeFileSync(trackerPath, JSON.stringify(state, null, 2) + '\n', 'utf-8')

  const total = state.milestones.reduce((s, m) => s + m.subtasks.length, 0)
  const done = state.milestones.reduce((s, m) => s + m.subtasks.filter((t) => t.done).length, 0)
  const logs = state.agent_log?.length ?? 0
  const checklist = state.submission_checklist?.categories?.reduce((s, c) => s + c.items.length, 0) ?? 0
  const reviews = state.review_sessions?.length ?? 0
  console.log(`  ${done}/${total} tasks · ${logs} log entries · ${checklist} checklist items · ${reviews} review sessions`)
}

console.log('Seeding Owsso OS design data...')
console.log(`Projects root: ${PROJECTS_ROOT}`)

for (const project of PROJECTS) {
  seedProject(project)
}

console.log('\nDone. Open Owsso OS — active project should be Helio Apps Command Panel.')
