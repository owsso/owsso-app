import { Ajv } from 'ajv'
import type { TrackerState } from './tracker.js'

const ajv = new Ajv({ allErrors: true, strict: false })

const trackerSchema = {
  type: 'object',
  required: ['project', 'milestones', 'submission_checklist', 'agents', 'agent_log'],
  properties: {
    project: { type: 'object' },
    milestones: { type: 'array' },
    submission_checklist: { type: 'object' },
    agents: { type: 'array' },
    agent_log: { type: 'array' },
    schedule: { type: 'object' },
  },
  additionalProperties: true,
} as const

const validate = ajv.compile(trackerSchema)

export function validateTrackerState(state: TrackerState): void {
  if (!validate(state)) {
    const detail = validate.errors
      ?.map((e: { instancePath?: string; message?: string }) => `${e.instancePath} ${e.message}`)
      .join('; ')
    throw new Error(`Tracker validation failed: ${detail || 'unknown error'}`)
  }
}

export function validateTrackerJson(json: string): void {
  const parsed = JSON.parse(json) as TrackerState
  validateTrackerState(parsed)
}
