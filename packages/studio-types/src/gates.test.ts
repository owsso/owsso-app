import { describe, expect, it } from 'vitest'
import { checkTaskDependencyGate, validateTaskCompletion } from './gates.js'

const tracker = {
  milestones: [
    {
      id: 'discovery',
      title: 'Discovery',
      dependencies: [],
      subtasks: [
        { id: 'a', label: 'Task A', status: 'done', done: true, depends_on: [] },
        { id: 'b', label: 'Task B', status: 'todo', done: false, depends_on: ['a'] },
      ],
    },
    {
      id: 'strategy',
      title: 'Strategy',
      dependencies: ['discovery'],
      subtasks: [
        { id: 'c', label: 'Task C', status: 'todo', done: false, depends_on: ['b'] },
      ],
    },
  ],
}

describe('checkTaskDependencyGate', () => {
  it('passes when precursors are done', () => {
    expect(checkTaskDependencyGate(tracker, 'b', 'discovery').pass).toBe(true)
  })

  it('blocks when a direct precursor is incomplete', () => {
    const blockedTracker = {
      milestones: [
        {
          id: 'discovery',
          title: 'Discovery',
          dependencies: [],
          subtasks: [
            { id: 'a', label: 'Task A', status: 'todo', done: false, depends_on: [] },
            { id: 'b', label: 'Task B', status: 'todo', done: false, depends_on: ['a'] },
          ],
        },
      ],
    }
    const result = checkTaskDependencyGate(blockedTracker, 'b', 'discovery')
    expect(result.pass).toBe(false)
    if (!result.pass) {
      expect(result.reason).toContain('Task A')
    }
  })

  it('blocks when a precursor is blocked', () => {
    const blockedTracker = {
      milestones: [
        {
          id: 'discovery',
          title: 'Discovery',
          dependencies: [],
          subtasks: [
            {
              id: 'a',
              label: 'Task A',
              status: 'blocked',
              done: false,
              depends_on: [],
              blocked_by: 'operator',
            },
            { id: 'b', label: 'Task B', status: 'todo', done: false, depends_on: ['a'] },
          ],
        },
      ],
    }
    const result = checkTaskDependencyGate(blockedTracker, 'b', 'discovery')
    expect(result.pass).toBe(false)
  })

  it('blocks when milestone dependencies are incomplete', () => {
    const result = checkTaskDependencyGate(tracker, 'c', 'strategy')
    expect(result.pass).toBe(false)
    if (!result.pass) {
      expect(result.reason).toContain('Discovery')
    }
  })
})

describe('validateTaskCompletion', () => {
  it('ignores non-completion transitions', () => {
    expect(
      validateTaskCompletion({
        taskId: 'b',
        milestoneId: 'discovery',
        tracker,
        targetStatus: undefined,
      }).pass,
    ).toBe(true)
  })
})
