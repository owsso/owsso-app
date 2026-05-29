import type { TrackerState } from '../main/parser'
import {
  getProjectKindTagsFromTracker,
  type ProjectKind,
} from '../common/projectKindCore'
import { getColor } from './palette'

export type { ProjectKind }

export const PROJECT_KIND_META: Record<
  ProjectKind,
  { label: string; color: string; description: string }
> = {
  creative: {
    label: 'CREATIVE',
    get color() { return getColor('--palette-terracotta-light') },
    description: 'Studio agents and creative delivery',
  },
  code: {
    label: 'CODE',
    get color() { return getColor('--palette-hero') },
    description: 'Engineering and product build',
  },
  mixed: {
    label: 'MIXED',
    get color() { return getColor('--palette-lavender') },
    description: 'Creative + code in one project',
  },
  general: {
    label: 'GENERAL',
    get color() { return getColor('--palette-sage-muted') },
    description: 'Bootstrap or standard Owsso project workflow',
  },
}

/** Tags to show in the header — mixed projects get CREATIVE + CODE, not a single MIXED pill. */
export function getProjectKindTags(tracker: TrackerState | null): ProjectKind[] {
  return getProjectKindTagsFromTracker(tracker)
}

export function inferProjectKind(tracker: TrackerState | null): ProjectKind {
  const tags = getProjectKindTags(tracker)
  const hasCreative = tags.includes('creative')
  const hasCode = tags.includes('code')

  if (hasCreative && hasCode) return 'mixed'
  if (hasCreative) return 'creative'
  if (hasCode) return 'code'
  return 'general'
}

export function isStudioRoutedTask(
  subtask: TrackerState['milestones'][number]['subtasks'][number]
): boolean {
  return Boolean(subtask.agent_target)
}

export function isAgentOwnedTask(
  subtask: TrackerState['milestones'][number]['subtasks'][number]
): boolean {
  return isStudioRoutedTask(subtask) || subtask.execution_mode === 'agent' || subtask.execution_mode === 'pair'
}
