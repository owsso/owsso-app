#!/usr/bin/env node
/**
 * Parse roadmaps and enrich demo trackers with realistic progress + owsso operator data.
 */
import { readFileSync, writeFileSync, existsSync } from 'fs'
import { join, resolve } from 'path'
import { spawnSync } from 'child_process'

const ROOT = resolve(import.meta.dirname, '..')
const PROJECTS_ROOT = process.env.OWSSO_PROJECTS_ROOT
  || 'h:\\My Drive\\owsso\\-   owsso-os\\03-Projects'

const OPERATOR = 'owsso'

const DEMO_PROJECTS = [
  {
    path: join(PROJECTS_ROOT, 'Client', '260524-NovaCoffee-Rebrand'),
    displayName: 'Nova Coffee Rebrand',
    doneTaskIds: ['discovery_001', 'discovery_002'],
    inProgressIds: ['discovery_003'],
    owssoTasks: ['discovery_004', 'strategy_002', 'strategy_003'],
    log: [
      { action: 'complete_task', description: 'Collected client brief and assets', target: 'discovery_001' },
      { action: 'complete_task', description: 'Competitor audit draft saved', target: 'discovery_002' },
      { action: 'start_task', description: 'Running brand assessment', target: 'discovery_003', agent: 'brand-assessment' },
    ],
  },
  {
    path: join(PROJECTS_ROOT, 'Client', '260601-HelioApps-CommandPanel'),
    displayName: 'Helio Apps Command Panel',
    doneTaskIds: ['foundation_001', 'foundation_002', 'foundation_003'],
    inProgressIds: ['product_core_001'],
    owssoTasks: ['quality_003', 'ship_002'],
    log: [
      { action: 'complete_task', description: 'Electron shell scaffolded', target: 'foundation_001' },
      { action: 'complete_task', description: 'File watcher wired', target: 'foundation_002' },
      { action: 'start_task', description: 'Building swim lane view', target: 'product_core_001' },
    ],
  },
  {
    path: join(PROJECTS_ROOT, 'Personal', '260310-MotionReel-Portfolio'),
    displayName: 'Motion Reel Portfolio',
    doneTaskIds: ['concept_001', 'concept_002'],
    inProgressIds: ['production_001'],
    owssoTasks: ['concept_003', 'production_002'],
    log: [
      { action: 'complete_task', description: 'Moodboard exported', target: 'concept_001' },
      { action: 'start_task', description: 'Blocking animatic', target: 'production_001', agent: null },
    ],
  },
  {
    path: join(PROJECTS_ROOT, 'Personal', '_sandbox'),
    displayName: 'Personal Sandbox',
    doneTaskIds: ['sandbox_bootstrap_001'],
    inProgressIds: [],
    owssoTasks: ['experiments_002'],
    log: [
      { action: 'complete_task', description: 'Sandbox structure mirrored', target: 'sandbox_bootstrap_001' },
    ],
  },
  {
    path: join(PROJECTS_ROOT, '_test'),
    displayName: 'Owsso OS Dev Test',
    doneTaskIds: ['public_profile_bootstrap_001', 'public_profile_bootstrap_002'],
    inProgressIds: ['tracker_and_dashboard_001'],
    owssoTasks: ['public_profile_bootstrap_003'],
    log: [
      { action: 'complete_task', description: 'Generic profile bootstrapped', target: 'public_profile_bootstrap_001' },
    ],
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
      stdio: 'inherit',
      shell: true,
    }
  )
  if (result.status !== 0) {
    throw new Error(`Parser failed for ${projectPath}`)
  }
}

function enrichTracker(projectPath, config) {
  const trackerPath = join(projectPath, 'owsso-tracker.json')
  if (!existsSync(trackerPath)) throw new Error(`Missing tracker: ${trackerPath}`)

  const state = JSON.parse(readFileSync(trackerPath, 'utf-8'))
  state.project.name = config.displayName

  const doneSet = new Set(config.doneTaskIds)
  const inProgressSet = new Set(config.inProgressIds)
  const owssoSet = new Set(config.owssoTasks)

  let total = 0
  let done = 0

  for (const milestone of state.milestones) {
    for (const task of milestone.subtasks) {
      total++
      if (doneSet.has(task.id)) {
        task.status = 'done'
        task.done = true
        task.completed_at = task.completed_at || new Date().toISOString()
        task.completed_by = task.agent_target ? task.agent_target : OPERATOR
        if (owssoSet.has(task.id)) task.assignee = OPERATOR
        done++
      } else if (inProgressSet.has(task.id)) {
        task.status = 'in_progress'
        task.done = false
        if (owssoSet.has(task.id)) task.assignee = OPERATOR
      } else if (owssoSet.has(task.id)) {
        task.assignee = OPERATOR
      }
    }
  }

  state.project.overall_progress = total > 0 ? parseFloat((done / total).toFixed(4)) : 0

  if (state.agents) {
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
        last_action_at: new Date().toISOString(),
        session_action_count: config.log.length,
      })
    }
  }

  const now = new Date().toISOString()
  state.agent_log = config.log.map((entry, i) => ({
    id: `log_${Date.now()}_${i}`,
    timestamp: now,
    agent_id: entry.agent || OPERATOR,
    action: entry.action,
    target_id: entry.target,
    description: entry.description,
    tags: entry.agent ? ['WRITE'] : ['NOTE'],
  }))

  writeFileSync(trackerPath, JSON.stringify(state, null, 2) + '\n', 'utf-8')
  console.log(`Enriched ${config.displayName} (${done}/${total} done)`)
}

for (const project of DEMO_PROJECTS) {
  if (!existsSync(join(project.path, 'docs/roadmap.md'))) {
    console.warn(`Skip missing: ${project.path}`)
    continue
  }
  console.log(`\n=== ${project.path} ===`)
  parseProject(project.path)
  enrichTracker(project.path, project)
}

console.log('\nDone seeding demo trackers.')
