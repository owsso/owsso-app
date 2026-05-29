import { useEffect, useState } from 'react'
import {
  useStore,
  selectCurrentWeek,
  selectTotalSubtasks,
  selectDoneSubtasks,
  selectOverallProgress,
  selectScheduleStatus,
} from '../store'

function useNowClock(tickMs = 30_000) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), tickMs)
    return () => window.clearInterval(id)
  }, [tickMs])

  return now
}

export function StatusBarTime() {
  const now = useNowClock()
  const todayLabel = now.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
  const clockLabel = now.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })

  return (
    <div className="status-bar-time" aria-label={`${clockLabel}, ${todayLabel}`}>
      <span className="status-bar-time-clock">{clockLabel}</span>
      <span className="status-bar-time-sep" aria-hidden="true">·</span>
      <span className="status-bar-time-date">{todayLabel}</span>
    </div>
  )
}

function ProgressRing({ pct, size = 32, strokeWidth = 3 }: { pct: number; size?: number; strokeWidth?: number }) {
  const ringR = (size - strokeWidth) / 2 - 1
  const circumference = 2 * Math.PI * ringR
  const offset = circumference - (pct / 100) * circumference

  return (
    <div className="progress-ring-inline">
      <div className="progress-ring-container" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle className="progress-ring-disc" cx={size / 2} cy={size / 2} r={ringR - 1.5} />
          <circle
            className="progress-ring-track"
            cx={size / 2}
            cy={size / 2}
            r={ringR}
            strokeWidth={strokeWidth}
          />
          <circle
            className="progress-ring-fill"
            cx={size / 2}
            cy={size / 2}
            r={ringR}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>
        <span className="progress-ring-text">{pct}</span>
      </div>
    </div>
  )
}

export function StatusBar() {
  const tracker = useStore((s) => s.tracker)
  const now = useNowClock()

  if (!tracker) return null

  const week = selectCurrentWeek(tracker)
  const total = selectTotalSubtasks(tracker)
  const done = selectDoneSubtasks(tracker)
  const pct = Math.round(selectOverallProgress(tracker) * 100)
  const status = selectScheduleStatus(tracker)

  const fmtDate = (iso: string) =>
    new Date(iso + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

  const targetDateStr = tracker.project.target_submit_date
  let deadlinePrimary: string | null = null
  let isOverdue = false

  if (targetDateStr) {
    const targetDate = new Date(targetDateStr + 'T00:00:00')
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const diffDays = Math.ceil((targetDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
    if (diffDays > 0) deadlinePrimary = `${diffDays} days left`
    else if (diffDays === 0) {
      deadlinePrimary = 'Due today'
      isOverdue = true
    } else {
      deadlinePrimary = `${Math.abs(diffDays)} days overdue`
      isOverdue = true
    }
  }

  const statusLabel = status === 'on_track' ? 'On track' : status === 'behind' ? 'Behind' : 'Ahead'
  const scheduleClass =
    status === 'behind' ? 'status-bar-schedule--behind' : 'status-bar-schedule--on-track'

  return (
    <div className="status-bar" style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}>
      <div className="status-bar-project titlebar-tooltip-trigger">
        <div className="status-bar-segment status-bar-segment--ring">
          <ProgressRing pct={pct} size={34} />
        </div>

        <div className="status-bar-segment status-bar-segment--metric">
          <div className="status-bar-metric-block">
            <span className="status-bar-metric">{done}/{total}</span>
            <span className="status-bar-metric-caption">tasks</span>
          </div>
        </div>

        <div className="status-bar-segment status-bar-segment--deadline">
          <div className="status-bar-deadline-block">
            {deadlinePrimary ? (
              <span className={`status-bar-deadline ${isOverdue ? 'status-bar-deadline--overdue' : ''}`}>
                {deadlinePrimary}
              </span>
            ) : null}
            <span className="status-bar-week">Week {week}</span>
          </div>
        </div>

        <div className="status-bar-segment status-bar-segment--schedule">
          <span className={`status-bar-schedule ${scheduleClass}`}>
            <span className="status-bar-schedule-dot" aria-hidden="true" />
            {statusLabel}
          </span>
        </div>

        <span className="status-bar-metric status-bar-metric--compact md:hidden">{pct}%</span>

        <div className="titlebar-tooltip">
          <span className="block">Start: {fmtDate(tracker.project.start_date)}</span>
          <span className="block">Submit: {fmtDate(tracker.project.target_submit_date)}</span>
        </div>
      </div>
    </div>
  )
}
