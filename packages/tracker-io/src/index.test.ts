import { describe, expect, it } from 'vitest'
import {
  AGENT_LOG_CAP,
  enqueueTrackerWrite,
  rotateAgentLog,
  type AgentLogEntry,
} from '../src/index.js'

function makeLog(n: number): AgentLogEntry[] {
  return Array.from({ length: n }, (_, i) => ({
    timestamp: new Date(2026, 0, 1, 0, 0, i).toISOString(),
    agent_id: 'test',
    action: `action-${i}`,
  }))
}

describe('rotateAgentLog', () => {
  it('leaves log unchanged when under cap', () => {
    const state = { agent_log: makeLog(10) }
    const result = rotateAgentLog(state, '/tmp/tracker.json')
    expect(result.agent_log).toHaveLength(10)
  })

  it('trims to cap when over limit', () => {
    const state = { agent_log: makeLog(AGENT_LOG_CAP + 50) }
    const result = rotateAgentLog(state, '/tmp/tracker.json')
    expect(result.agent_log).toHaveLength(AGENT_LOG_CAP)
  })
})

describe('enqueueTrackerWrite', () => {
  it('serializes concurrent writes', async () => {
    const order: number[] = []
    await Promise.all([
      enqueueTrackerWrite(async () => {
        await new Promise((r) => setTimeout(r, 20))
        order.push(1)
      }),
      enqueueTrackerWrite(async () => {
        order.push(2)
      }),
    ])
    expect(order).toEqual([1, 2])
  })
})
