import { describe, expect, it } from 'vitest'
import { validateTaskCompletion } from '@owsso/studio-types'
import { buildBrandMotionWebsiteTracker } from '../templates/brandMotionWebsite.v1.js'
import { assertTaskCompletionAllowed } from '../src/renderer/lib/taskGates.js'

describe('studio pipeline gates', () => {
  const tracker = buildBrandMotionWebsiteTracker({ projectName: 'Gate Test' })

  it('rejects MCP-style completion when precursor is incomplete', () => {
    const result = validateTaskCompletion({
      taskId: 'discovery_002',
      milestoneId: 'discovery',
      tracker,
      targetStatus: 'review',
    })
    expect(result.pass).toBe(false)
    if (!result.pass) {
      expect(result.reason).toContain('Client brief intake')
    }
  })

  it('rejects UI completion helper for blocked downstream task', () => {
    const reason = assertTaskCompletionAllowed(
      tracker,
      'strategy_001',
      'strategy',
      'done',
    )
    expect(reason).toBeTruthy()
    expect(reason).toContain('Discovery')
  })

  it('allows completion once precursors are marked done', () => {
    const ready = structuredClone(tracker)
    for (const id of ['discovery_001', 'discovery_002', 'discovery_003']) {
      for (const milestone of ready.milestones) {
        const task = milestone.subtasks.find((entry) => entry.id === id)
        if (task) {
          task.status = 'done'
          task.done = true
        }
      }
    }

    const result = validateTaskCompletion({
      taskId: 'strategy_001',
      milestoneId: 'strategy',
      tracker: ready,
      targetStatus: 'done',
    })
    expect(result.pass).toBe(true)
  })

  it('agent blocked-task cycle completes under 30 seconds on fixture load', () => {
    const started = performance.now()

    const blocked = validateTaskCompletion({
      taskId: 'website_003',
      milestoneId: 'website',
      tracker,
      targetStatus: 'done',
    })
    expect(blocked.pass).toBe(false)

    const released = structuredClone(tracker)
    const chain = [
      'discovery_001',
      'discovery_002',
      'discovery_003',
      'strategy_001',
      'strategy_002',
      'strategy_003',
      'identity_001',
      'identity_002',
      'identity_003',
      'website_001',
      'website_002',
    ]
    for (const id of chain) {
      for (const milestone of released.milestones) {
        const task = milestone.subtasks.find((entry) => entry.id === id)
        if (task) {
          task.status = 'done'
          task.done = true
          task.blocked_by = null
        }
      }
    }

    const cleared = validateTaskCompletion({
      taskId: 'website_003',
      milestoneId: 'website',
      tracker: released,
      targetStatus: 'done',
    })
    expect(cleared.pass).toBe(true)

    expect(performance.now() - started).toBeLessThan(30_000)
  })
})

describe('brandMotionWebsite template pipeline', () => {
  it('emits sequential creative phases for swim lanes', () => {
    const tracker = buildBrandMotionWebsiteTracker({ projectName: 'Swim Lane Test' })
    expect(tracker.schedule.phases.map((phase) => phase.id)).toEqual([
      'phase_discovery',
      'phase_strategy',
      'phase_identity',
      'phase_website',
    ])
    expect(tracker.milestones.length).toBe(4)
    expect(tracker.milestones[1]?.dependencies).toContain('discovery')
  })

  it('chains subtask depends_on across milestones', () => {
    const tracker = buildBrandMotionWebsiteTracker({ projectName: 'DAG Test' })
    const strategyTask = tracker.milestones
      .find((m) => m.id === 'strategy')
      ?.subtasks.find((t) => t.id === 'strategy_001')
    expect(strategyTask?.depends_on).toContain('discovery_003')
  })
})
