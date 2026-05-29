import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { diffTrackerStates, hasTrackerDiff } from '@owsso/studio-data'
import type { ProjectProfile } from '@owsso/studio-types'
import { mergeCanonicalAgentRoster } from './canonical-agents.js'
import { readProjectProfile } from './parsing/router.js'
import { previewTemplateTrackerState } from './parsing/profiles/template-pipeline.js'
import type { TrackerState } from './parser.js'
import { preserveExistingState } from './parser.js'

export type TrackerRegeneratePreview = {
  parserVersion: 1 | 2
  templateId: string | null
  before: TrackerState | null
  after: TrackerState | null
  diff: ReturnType<typeof diffTrackerStates>
  hasChanges: boolean
}

function parseExistingTracker(trackerPath: string): TrackerState | null {
  if (!existsSync(trackerPath)) return null
  try {
    return JSON.parse(readFileSync(trackerPath, 'utf-8')) as TrackerState
  } catch {
    return null
  }
}

export function previewTrackerRegenerate(
  projectRoot: string,
  trackerPath: string,
  profile: ProjectProfile | null,
): TrackerRegeneratePreview {
  const parserVersion = profile?.parser_version ?? 1

  if (parserVersion === 2 && profile) {
    const { before, after } = previewTemplateTrackerState(profile, trackerPath)
    return {
      parserVersion,
      templateId: profile.template_id,
      before,
      after,
      diff: diffTrackerStates(before, after),
      hasChanges: hasTrackerDiff(before, after),
    }
  }

  const before = parseExistingTracker(trackerPath)
  return {
    parserVersion,
    templateId: profile?.template_id ?? null,
    before,
    after: before,
    diff: [],
    hasChanges: false,
  }
}

export function commitTrackerRegenerate(
  trackerPath: string,
  after: TrackerState,
): { success: true; state: TrackerState } | { success: false; error: string } {
  try {
    let state = after
    state = preserveExistingState(state, trackerPath)
    if (Array.isArray(state.agents)) {
      state.agents = mergeCanonicalAgentRoster(state.agents)
    }

    const totalSubtasks = state.milestones.reduce((sum, m) => sum + m.subtasks.length, 0)
    const doneSubtasks = state.milestones.reduce(
      (sum, m) => sum + m.subtasks.filter((t) => t.done).length,
      0,
    )
    state.project.overall_progress =
      totalSubtasks > 0 ? parseFloat((doneSubtasks / totalSubtasks).toFixed(4)) : 0

    writeFileSync(trackerPath, JSON.stringify(state, null, 2), 'utf-8')
    return { success: true, state }
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : String(err),
    }
  }
}

export function readProfileForProject(projectRoot: string): ProjectProfile | null {
  return readProjectProfile(projectRoot)
}
