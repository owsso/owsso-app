import { validateTaskCompletion, type TaskCompletionTarget } from '@owsso/studio-types'
import type { TrackerState } from '../../main/parser'

export function assertTaskCompletionAllowed(
  tracker: TrackerState,
  taskId: string,
  milestoneId: string,
  targetStatus: TaskCompletionTarget,
): string | null {
  const result = validateTaskCompletion({
    taskId,
    milestoneId,
    tracker,
    targetStatus,
  })
  return result.pass ? null : result.reason
}
