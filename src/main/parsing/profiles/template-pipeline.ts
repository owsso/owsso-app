import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import type { ProjectProfile } from '@owsso/studio-types'
import { preserveExistingState, type TrackerState } from '../../parser.js'
import { getTemplateById } from '../../../../templates/registry.js'

export interface TemplateParseOptions {
  profile: ProjectProfile
  outputPath: string
}

export function buildTemplateTrackerState(profile: ProjectProfile): TrackerState {
  const template = getTemplateById(profile.template_id)
  if (!template) {
    throw new Error(`Unknown template pipeline: ${profile.template_id}`)
  }

  return template.build({ projectName: profile.name })
}

export function parseTemplatePipeline(opts: TemplateParseOptions): {
  state: TrackerState
  counts: { milestones: number; subtasks: number; categories: number; checklistItems: number }
} {
  let state = buildTemplateTrackerState(opts.profile)
  state = preserveExistingState(state, opts.outputPath)

  const totalSubtasks = state.milestones.reduce((sum, m) => sum + m.subtasks.length, 0)
  const doneSubtasks = state.milestones.reduce(
    (sum, m) => sum + m.subtasks.filter((t) => t.done).length,
    0,
  )
  state.project.overall_progress =
    totalSubtasks > 0 ? parseFloat((doneSubtasks / totalSubtasks).toFixed(4)) : 0

  writeFileSync(opts.outputPath, JSON.stringify(state, null, 2), 'utf-8')

  const totalItems = state.submission_checklist.categories.reduce((sum, c) => sum + c.items.length, 0)

  return {
    state,
    counts: {
      milestones: state.milestones.length,
      subtasks: totalSubtasks,
      categories: state.submission_checklist.categories.length,
      checklistItems: totalItems,
    },
  }
}

export function previewTemplateTrackerState(
  profile: ProjectProfile,
  existingTrackerPath: string,
): { before: TrackerState | null; after: TrackerState } {
  let after = buildTemplateTrackerState(profile)
  after = preserveExistingState(after, existingTrackerPath)

  let before: TrackerState | null = null
  if (existsSync(existingTrackerPath)) {
    try {
      before = JSON.parse(readFileSync(existingTrackerPath, 'utf-8')) as TrackerState
    } catch {
      before = null
    }
  }

  return { before, after }
}
