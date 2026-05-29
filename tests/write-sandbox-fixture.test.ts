import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildSandboxTracker } from '../templates/sandbox.v1.js'

describe('sandbox fixture writer', () => {
  it('writes fixtures/sandbox-task-board.json from sandbox.v1 template', () => {
    const state = buildSandboxTracker({ projectName: 'Personal Sandbox' })
    state.project.overall_progress = 0.25

    const bootstrapTask = state.milestones
      .flatMap((m) => m.subtasks)
      .find((t) => t.id === 'sandbox_bootstrap_001')
    expect(bootstrapTask).toBeTruthy()
    if (bootstrapTask) {
      bootstrapTask.status = 'done'
      bootstrapTask.done = true
      bootstrapTask.completed_at = '2026-05-06T14:30:00.000Z'
      bootstrapTask.completed_by = 'owsso'
    }

    const experimentsTask = state.milestones
      .flatMap((m) => m.subtasks)
      .find((t) => t.id === 'experiments_002')
    expect(experimentsTask).toBeTruthy()
    if (experimentsTask) {
      experimentsTask.status = 'in_progress'
      experimentsTask.execution_mode = 'agent'
    }

    const fixture = {
      description: 'Template-generated sandbox Task Board fixture (IMP-F-08, sandbox.v1).',
      ...state,
    }

    writeFileSync(join(process.cwd(), 'fixtures/sandbox-task-board.json'), JSON.stringify(fixture, null, 2))
    expect(state.schedule.phases).toHaveLength(2)
  })
})
