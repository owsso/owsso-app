/**
 * Task completion gates — enforced by MCP complete_task and TaskDetailModal (Phase F).
 */

export type GateResult = { pass: true } | { pass: false; reason: string }

export type GateSubtaskSnapshot = {
  id: string
  label: string
  status: string
  done: boolean
  depends_on?: string[]
  blocked_by?: string | string[] | null
}

export type GateMilestoneSnapshot = {
  id: string
  title: string
  subtasks: GateSubtaskSnapshot[]
  dependencies?: string[]
}

export type GateTrackerSnapshot = {
  milestones: GateMilestoneSnapshot[]
}

export type TaskCompletionTarget = 'review' | 'done'

export type TaskGateContext = {
  taskId: string
  milestoneId: string
  trackerPath?: string
  tracker?: GateTrackerSnapshot
  targetStatus?: TaskCompletionTarget
}

export type TaskGate = (ctx: TaskGateContext) => GateResult | Promise<GateResult>

const gates = new Map<string, TaskGate>()

export function registerTaskGate(taskIdPattern: string, gate: TaskGate): void {
  gates.set(taskIdPattern, gate)
}

function findTaskInTracker(
  tracker: GateTrackerSnapshot,
  taskId: string,
): { task: GateSubtaskSnapshot; milestone: GateMilestoneSnapshot } | null {
  for (const milestone of tracker.milestones) {
    const task = milestone.subtasks.find((entry) => entry.id === taskId)
    if (task) return { task, milestone }
  }
  return null
}

function findTaskById(tracker: GateTrackerSnapshot, taskId: string): GateSubtaskSnapshot | null {
  for (const milestone of tracker.milestones) {
    const task = milestone.subtasks.find((entry) => entry.id === taskId)
    if (task) return task
  }
  return null
}

function isTaskComplete(task: GateSubtaskSnapshot): boolean {
  return task.done === true && task.status === 'done'
}

function isTaskBlocked(task: GateSubtaskSnapshot): boolean {
  if (task.status === 'blocked') return true
  if (task.blocked_by == null) return false
  if (Array.isArray(task.blocked_by)) return task.blocked_by.length > 0
  return String(task.blocked_by).length > 0
}

export function checkMilestoneDependencyGate(
  tracker: GateTrackerSnapshot,
  milestoneId: string,
): GateResult {
  const milestone = tracker.milestones.find((entry) => entry.id === milestoneId)
  if (!milestone?.dependencies?.length) return { pass: true }

  for (const depMilestoneId of milestone.dependencies) {
    const depMilestone = tracker.milestones.find((entry) => entry.id === depMilestoneId)
    if (!depMilestone) {
      return {
        pass: false,
        reason: `Milestone "${milestone.title}" depends on missing milestone "${depMilestoneId}".`,
      }
    }

    const incomplete = depMilestone.subtasks.filter((task) => !isTaskComplete(task))
    if (incomplete.length > 0) {
      return {
        pass: false,
        reason: `Milestone "${milestone.title}" is blocked by incomplete milestone "${depMilestone.title}" (${incomplete.length} task(s) remaining).`,
      }
    }
  }

  return { pass: true }
}

export function checkTaskDependencyGate(
  tracker: GateTrackerSnapshot,
  taskId: string,
  milestoneId: string,
): GateResult {
  const located = findTaskInTracker(tracker, taskId)
  if (!located) {
    return { pass: false, reason: `Task "${taskId}" not found in tracker.` }
  }

  const { task } = located
  if (isTaskBlocked(task)) {
    return {
      pass: false,
      reason: `Task "${task.label}" is blocked and cannot advance.`,
    }
  }

  const milestoneGate = checkMilestoneDependencyGate(tracker, milestoneId)
  if (!milestoneGate.pass) return milestoneGate

  for (const depId of task.depends_on ?? []) {
    const predecessor = findTaskById(tracker, depId)
    if (!predecessor) {
      return {
        pass: false,
        reason: `Task "${task.label}" depends on missing task "${depId}".`,
      }
    }

    if (isTaskBlocked(predecessor)) {
      return {
        pass: false,
        reason: `Task "${task.label}" is blocked because precursor "${predecessor.label}" is blocked.`,
      }
    }

    if (!isTaskComplete(predecessor)) {
      return {
        pass: false,
        reason: `Task "${task.label}" is blocked until precursor "${predecessor.label}" is done.`,
      }
    }
  }

  return { pass: true }
}

export function validateTaskCompletion(ctx: TaskGateContext): GateResult {
  if (!ctx.tracker) return { pass: true }
  if (ctx.targetStatus !== 'review' && ctx.targetStatus !== 'done') return { pass: true }
  return checkTaskDependencyGate(ctx.tracker, ctx.taskId, ctx.milestoneId)
}

export async function runTaskGate(ctx: TaskGateContext): Promise<GateResult> {
  const completionGate = validateTaskCompletion(ctx)
  if (!completionGate.pass) return completionGate

  const exact = gates.get(ctx.taskId)
  if (exact) return exact(ctx)

  for (const [pattern, gate] of gates) {
    if (pattern.endsWith('*') && ctx.taskId.startsWith(pattern.slice(0, -1))) {
      return gate(ctx)
    }
  }

  return { pass: true }
}
