import { useEffect, useMemo } from 'react'
import { Play, Square } from 'lucide-react'
import { useStore } from '../../store'
import { useStudioProjectId } from '../../hooks/useStudioProjectId'

function formatElapsed(startedAt: string, tick: number): string {
  void tick
  const ms = Date.now() - new Date(startedAt).getTime()
  const totalSec = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  const s = totalSec % 60
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return `${m}:${String(s).padStart(2, '0')}`
}

interface TaskTimerProps {
  taskId: string
  compact?: boolean
}

export function TaskTimer({ taskId, compact = false }: TaskTimerProps) {
  const projectId = useStudioProjectId()
  const activeTimer = useStore((s) => s.activeTimer)
  const timerTick = useStore((s) => s.timerTick)
  const loadActiveTimer = useStore((s) => s.loadActiveTimer)
  const startTaskTimer = useStore((s) => s.startTaskTimer)
  const stopTaskTimer = useStore((s) => s.stopTaskTimer)
  const tickTimer = useStore((s) => s.tickTimer)

  const isRunning = activeTimer?.task_id === taskId && activeTimer?.project_id === projectId
  const otherRunning =
    activeTimer != null && !(activeTimer.task_id === taskId && activeTimer.project_id === projectId)

  useEffect(() => {
    void loadActiveTimer()
  }, [loadActiveTimer])

  useEffect(() => {
    if (!isRunning) return
    const id = window.setInterval(tickTimer, 1000)
    return () => window.clearInterval(id)
  }, [isRunning, tickTimer])

  const label = useMemo(() => {
    if (!isRunning || !activeTimer) return '0:00'
    return formatElapsed(activeTimer.started_at, timerTick)
  }, [isRunning, activeTimer, timerTick])

  if (!projectId) {
    return compact ? null : (
      <p className="text-caption text-muted">Link this workspace to a Studio project to track time.</p>
    )
  }

  async function handleToggle() {
    if (isRunning) {
      await stopTaskTimer()
      return
    }
    if (otherRunning) {
      await stopTaskTimer()
    }
    await startTaskTimer(projectId!, taskId)
  }

  return (
    <div
      className={`inline-flex items-center gap-2 ${compact ? '' : 'rounded-lg border border-border bg-surface/30 px-3 py-2'}`}
    >
      {!compact ? <span className="text-caption font-mono uppercase tracking-wide text-muted">Timer</span> : null}
      <span
        className={`font-mono text-body-sm tabular-nums ${isRunning ? 'text-accent' : 'text-muted'}`}
        aria-live="polite"
      >
        {label}
      </span>
      <button
        type="button"
        onClick={() => void handleToggle()}
        className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-caption font-medium ${
          isRunning
            ? 'bg-red-500/15 text-red-300 hover:bg-red-500/25'
            : 'bg-accent/15 text-accent hover:bg-accent/25'
        }`}
        aria-label={isRunning ? 'Stop timer' : 'Start timer'}
      >
        {isRunning ? <Square size={12} /> : <Play size={12} />}
        {isRunning ? 'Stop' : 'Start'}
      </button>
    </div>
  )
}
