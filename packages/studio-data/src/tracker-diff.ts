export type TrackerDiffKind = 'add' | 'remove' | 'change'

export type TrackerDiffEntry = {
  path: string
  kind: TrackerDiffKind
  before?: string
  after?: string
}

type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue }

function summarizeTask(task: {
  id?: string
  label?: string
  status?: string
  done?: boolean
}): string {
  const id = task.id ?? '?'
  const label = task.label ?? id
  const status = task.status ?? (task.done ? 'done' : 'todo')
  return `${id} · ${label} · ${status}`
}

function collectTaskRows(tracker: unknown): Map<string, string> {
  const rows = new Map<string, string>()
  if (!tracker || typeof tracker !== 'object') return rows

  const milestones = (tracker as { milestones?: unknown[] }).milestones ?? []
  for (const milestone of milestones) {
    if (!milestone || typeof milestone !== 'object') continue
    const msId = String((milestone as { id?: string }).id ?? 'milestone')
    const subtasks = (milestone as { subtasks?: unknown[] }).subtasks ?? []
    for (const subtask of subtasks) {
      if (!subtask || typeof subtask !== 'object') continue
      const id = String((subtask as { id?: string }).id ?? '')
      if (!id) continue
      rows.set(`${msId}/${id}`, summarizeTask(subtask as { id: string; label: string; status: string; done: boolean }))
    }
  }
  return rows
}

function collectPhaseRows(tracker: unknown): Map<string, string> {
  const rows = new Map<string, string>()
  if (!tracker || typeof tracker !== 'object') return rows
  const phases = (tracker as { schedule?: { phases?: unknown[] } }).schedule?.phases ?? []
  for (const phase of phases) {
    if (!phase || typeof phase !== 'object') continue
    const id = String((phase as { id?: string }).id ?? '')
    if (!id) continue
    const title = String((phase as { title?: string }).title ?? id)
    const start = String((phase as { start_week?: number }).start_week ?? '?')
    const end = String((phase as { end_week?: number }).end_week ?? '?')
    rows.set(id, `${title} (W${start}–W${end})`)
  }
  return rows
}

export function diffTrackerStates(before: unknown, after: unknown): TrackerDiffEntry[] {
  const entries: TrackerDiffEntry[] = []

  const beforeName =
    before && typeof before === 'object'
      ? String((before as { project?: { name?: string } }).project?.name ?? '')
      : ''
  const afterName =
    after && typeof after === 'object'
      ? String((after as { project?: { name?: string } }).project?.name ?? '')
      : ''
  if (beforeName !== afterName) {
    entries.push({
      path: 'project.name',
      kind: 'change',
      before: beforeName || '(empty)',
      after: afterName || '(empty)',
    })
  }

  const beforePhases = collectPhaseRows(before)
  const afterPhases = collectPhaseRows(after)
  const phaseIds = new Set([...beforePhases.keys(), ...afterPhases.keys()])
  for (const id of [...phaseIds].sort()) {
    const prev = beforePhases.get(id)
    const next = afterPhases.get(id)
    if (prev === next) continue
    if (prev == null) {
      entries.push({ path: `schedule.phases.${id}`, kind: 'add', after: next })
    } else if (next == null) {
      entries.push({ path: `schedule.phases.${id}`, kind: 'remove', before: prev })
    } else {
      entries.push({ path: `schedule.phases.${id}`, kind: 'change', before: prev, after: next })
    }
  }

  const beforeTasks = collectTaskRows(before)
  const afterTasks = collectTaskRows(after)
  const taskIds = new Set([...beforeTasks.keys(), ...afterTasks.keys()])
  for (const id of [...taskIds].sort()) {
    const prev = beforeTasks.get(id)
    const next = afterTasks.get(id)
    if (prev === next) continue
    if (prev == null) {
      entries.push({ path: `tasks.${id}`, kind: 'add', after: next })
    } else if (next == null) {
      entries.push({ path: `tasks.${id}`, kind: 'remove', before: prev })
    } else {
      entries.push({ path: `tasks.${id}`, kind: 'change', before: prev, after: next })
    }
  }

  return entries
}

export function hasTrackerDiff(before: unknown, after: unknown): boolean {
  return diffTrackerStates(before, after).length > 0
}

export function stableStringify(value: JsonValue): string {
  return JSON.stringify(value, null, 2)
}
