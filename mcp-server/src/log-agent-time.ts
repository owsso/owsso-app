import type { TrackerState } from './tracker.js'
import { openStudioDbWritable, resolveStudioProjectId } from './studio-db.js'
import { PROJECT_ROOT } from './tracker.js'

const COMPLEXITY_MINUTES: Record<string, number> = {
  small: 20,
  medium: 45,
  large: 90,
  architectural: 180,
}

function estimateMinutes(state: TrackerState, taskId: string, complexity?: string | null): number {
  const startEntry = [...state.agent_log]
    .reverse()
    .find((e) => e.target_id === taskId && (e.action === 'task_started' || e.action === 'start_task'))
  if (startEntry?.timestamp) {
    const mins = Math.round((Date.now() - new Date(startEntry.timestamp).getTime()) / 60000)
    if (mins >= 1 && mins <= 480) return mins
  }
  return COMPLEXITY_MINUTES[complexity ?? 'medium'] ?? COMPLEXITY_MINUTES.medium
}

export function logAgentCompleteTime(args: {
  taskId: string
  complexity?: string | null
  state: TrackerState
}): { logged: boolean; minutes?: number; reason?: string } {
  let db
  try {
    db = openStudioDbWritable()
    const schema = db.prepare(`SELECT value FROM schema_meta WHERE key = 'schema_version'`).get() as
      | { value: string }
      | undefined
    if (!schema || Number(schema.value) < 4) {
      return { logged: false, reason: 'schema_v4_required' }
    }

    const projectsRootRow = db.prepare(`SELECT value FROM settings WHERE key = 'projects_root'`).get() as
      | { value: string }
      | undefined
    const projectsRoot = projectsRootRow?.value ?? process.env.OWSSO_PROJECTS_ROOT ?? null
    const projectId = resolveStudioProjectId(db, PROJECT_ROOT, projectsRoot)
    if (!projectId) return { logged: false, reason: 'project_not_linked' }

    const project = db.prepare('SELECT client_id, is_demo, status FROM projects WHERE id = ?').get(projectId) as
      | { client_id: string | null; is_demo: number; status: string }
      | undefined
    if (!project) return { logged: false, reason: 'project_not_found' }
    if (project.is_demo === 1) return { logged: false, reason: 'demo_project' }
    if (!['active', 'today_pinned', 'lead', 'in_progress'].includes(project.status)) {
      return { logged: false, reason: 'project_readonly' }
    }

    const minutes = estimateMinutes(args.state, args.taskId, args.complexity)
    const ended = new Date().toISOString()
    const started = new Date(Date.now() - minutes * 60000).toISOString()
    const id = crypto.randomUUID()

    db.prepare(
      `INSERT INTO time_entries (
        id, project_id, task_id, client_id, started_at, ended_at, duration_minutes,
        billable, source, notes, is_demo, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, 'agent_estimate', ?, 0, ?)`
    ).run(
      id,
      projectId,
      args.taskId,
      project.client_id,
      started,
      ended,
      minutes,
      'Auto-estimated on MCP complete_task',
      ended
    )

    return { logged: true, minutes }
  } catch (err) {
    return { logged: false, reason: err instanceof Error ? err.message : String(err) }
  } finally {
    db?.close()
  }
}
