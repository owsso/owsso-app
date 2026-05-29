import { useState, useMemo } from 'react'
import { useStore } from '../store'
import type { Milestone, ReviewSession } from '../../main/parser'
import { domainColor, tagBackground } from '../palette'
import { getScheduleTotalWeeks, getTrackerSchedulePhases } from '../swimLaneSchedule'

interface CalendarTask {
  id: string
  label: string
  done: boolean
  planned: boolean
  domain: string
  milestoneTitle: string
  date: string
}

type ViewMode = 'month' | 'week'

function parseProjectStart(iso: string): Date {
  return new Date(`${iso}T00:00:00`)
}

function getWeekDays(projectStart: Date, weekIndex: number): Date[] {
  const start = new Date(projectStart)
  start.setDate(start.getDate() + weekIndex * 7)
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start)
    d.setDate(d.getDate() + i)
    return d
  })
}

function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function isToday(date: Date): boolean {
  const now = new Date()
  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  )
}

function isPast(date: Date): boolean {
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  return date < now
}

function formatDayHeader(date: Date): { day: string; date: number; month: string } {
  return {
    day: date.toLocaleDateString('en-US', { weekday: 'short' }),
    date: date.getDate(),
    month: date.toLocaleDateString('en-US', { month: 'short' }),
  }
}

function formatWeekRange(days: Date[]): string {
  const first = days[0]
  const last = days[6]
  const opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }
  return `${first.toLocaleDateString('en-US', opts)} – ${last.toLocaleDateString('en-US', opts)}, ${last.getFullYear()}`
}

function getCurrentWeekIndex(projectStart: Date, totalWeeks: number): number {
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  const diff = now.getTime() - projectStart.getTime()
  return Math.max(0, Math.min(totalWeeks - 1, Math.floor(diff / (7 * 24 * 60 * 60 * 1000))))
}

function buildTaskMap(
  milestones: Milestone[],
  reviewSessions: ReviewSession[],
  projectStart: Date,
): Map<string, CalendarTask[]> {
  const map = new Map<string, CalendarTask[]>()

  const addTask = (dateStr: string, task: CalendarTask) => {
    const existing = map.get(dateStr) || []
    existing.push(task)
    map.set(dateStr, existing)
  }

  for (const m of milestones) {
    if (m.id === 'pre_submission_extras') continue

    const weekStart = new Date(projectStart)
    weekStart.setDate(weekStart.getDate() + (m.week - 1) * 7)

    const incomplete = m.subtasks.filter((s) => !s.completed_at && s.status !== 'done')
    incomplete.forEach((s, index) => {
      const dayOffset = Math.min(4, index % 5)
      const plannedDate = new Date(weekStart)
      plannedDate.setDate(plannedDate.getDate() + dayOffset)
      addTask(toDateStr(plannedDate), {
        id: `planned-${s.id}`,
        label: s.label,
        done: false,
        planned: true,
        domain: m.domain,
        milestoneTitle: m.title,
        date: toDateStr(plannedDate),
      })
    })

    for (const s of m.subtasks) {
      if (!s.completed_at) continue

      const d = new Date(s.completed_at)
      const dateStr = toDateStr(d)

      addTask(dateStr, {
        id: s.id,
        label: s.label,
        done: s.done,
        planned: false,
        domain: m.domain,
        milestoneTitle: m.title,
        date: dateStr,
      })
    }
  }

  for (const session of reviewSessions) {
    for (const item of session.checklist) {
      if (!item.done || !item.checked_at) continue

      const d = new Date(item.checked_at)
      const dateStr = toDateStr(d)

      addTask(dateStr, {
        id: `${session.id}-${item.label.slice(0, 20)}`,
        label: item.label,
        done: true,
        planned: false,
        domain: `review_${session.lane}`,
        milestoneTitle: session.title,
        date: dateStr,
      })
    }
  }

  return map
}

function getMonthDays(year: number, month: number): Date[][] {
  const firstDay = new Date(year, month, 1)
  const startDayOfWeek = firstDay.getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const days: Date[] = []

  for (let i = startDayOfWeek - 1; i >= 0; i--) {
    days.push(new Date(year, month, -i))
  }

  for (let i = 1; i <= daysInMonth; i++) {
    days.push(new Date(year, month, i))
  }

  while (days.length < 42) {
    const lastDate = days[days.length - 1]
    const next = new Date(lastDate)
    next.setDate(next.getDate() + 1)
    days.push(next)
  }

  const rows: Date[][] = []
  for (let i = 0; i < days.length; i += 7) {
    rows.push(days.slice(i, i + 7))
  }

  if (rows.length === 6) {
    const lastRow = rows[5]
    if (lastRow.every((d) => d.getMonth() !== month)) {
      rows.pop()
    }
  }

  return rows
}

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function CalendarView() {
  const tracker = useStore((s) => s.tracker)

  const { projectStart, totalWeeks } = useMemo(() => {
    if (!tracker) {
      return { projectStart: new Date(), totalWeeks: 12 }
    }
    const phases = getTrackerSchedulePhases(tracker)
    return {
      projectStart: parseProjectStart(tracker.project.start_date),
      totalWeeks: Math.max(1, getScheduleTotalWeeks(phases)),
    }
  }, [tracker])

  const [viewMode, setViewMode] = useState<ViewMode>('month')
  const [weekIndex, setWeekIndex] = useState(() => getCurrentWeekIndex(projectStart, totalWeeks))

  const now = new Date()
  const [monthYear, setMonthYear] = useState({ year: now.getFullYear(), month: now.getMonth() })

  const taskMap = useMemo(() => {
    if (!tracker) return new Map<string, CalendarTask[]>()
    return buildTaskMap(tracker.milestones, tracker.review_sessions ?? [], projectStart)
  }, [tracker, projectStart])

  const days = useMemo(() => getWeekDays(projectStart, weekIndex), [projectStart, weekIndex])

  const weekTasks = useMemo(() => {
    let total = 0
    let done = 0
    let planned = 0
    for (const day of days) {
      const tasks = taskMap.get(toDateStr(day)) || []
      total += tasks.length
      done += tasks.filter((t) => t.done).length
      planned += tasks.filter((t) => t.planned).length
    }
    return { total, done, planned }
  }, [days, taskMap])

  const monthRows = useMemo(
    () => getMonthDays(monthYear.year, monthYear.month),
    [monthYear.year, monthYear.month],
  )

  const monthLabel = new Date(monthYear.year, monthYear.month).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })

  function goToPrevMonth() {
    setMonthYear((prev) => {
      const d = new Date(prev.year, prev.month - 1)
      return { year: d.getFullYear(), month: d.getMonth() }
    })
  }

  function goToNextMonth() {
    setMonthYear((prev) => {
      const d = new Date(prev.year, prev.month + 1)
      return { year: d.getFullYear(), month: d.getMonth() }
    })
  }

  function goToToday() {
    const today = new Date()
    if (viewMode === 'month') {
      setMonthYear({ year: today.getFullYear(), month: today.getMonth() })
    } else {
      setWeekIndex(getCurrentWeekIndex(projectStart, totalWeeks))
    }
  }

  function drillToWeek(date: Date) {
    const diff = date.getTime() - projectStart.getTime()
    const idx = Math.max(0, Math.min(totalWeeks - 1, Math.floor(diff / (7 * 24 * 60 * 60 * 1000))))
    setWeekIndex(idx)
    setViewMode('week')
  }

  if (!tracker) return null

  return (
    <div className="calendar-view">
      <div className="calendar-toolbar">
        <div>
          <h1 className="calendar-title">Calendar</h1>
          <p className="calendar-subtitle">
            {viewMode === 'month' ? (
              monthLabel
            ) : (
              <>
                Week {weekIndex + 1} of {totalWeeks} · {formatWeekRange(days)}
                {weekTasks.total > 0 && (
                  <span className="calendar-subtitle-accent">
                    {' '}
                    · {weekTasks.done} done
                    {weekTasks.planned > 0 ? ` · ${weekTasks.planned} planned` : ''}
                  </span>
                )}
              </>
            )}
          </p>
        </div>

        <div className="calendar-controls">
          <div className="calendar-segmented" role="tablist" aria-label="Calendar view">
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'month'}
              onClick={() => setViewMode('month')}
              className={`calendar-segment ${viewMode === 'month' ? 'calendar-segment--active' : ''}`}
            >
              Month
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'week'}
              onClick={() => setViewMode('week')}
              className={`calendar-segment ${viewMode === 'week' ? 'calendar-segment--active' : ''}`}
            >
              Week
            </button>
          </div>

          <div className="calendar-nav">
            {viewMode === 'month' ? (
              <>
                <button type="button" onClick={goToPrevMonth} className="calendar-nav-btn" aria-label="Previous month">
                  ← Prev
                </button>
                <div className="calendar-nav-divider" aria-hidden />
                <button type="button" onClick={goToToday} className="calendar-nav-btn calendar-nav-btn--today">
                  Today
                </button>
                <div className="calendar-nav-divider" aria-hidden />
                <button type="button" onClick={goToNextMonth} className="calendar-nav-btn" aria-label="Next month">
                  Next →
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setWeekIndex((w) => Math.max(0, w - 1))}
                  disabled={weekIndex === 0}
                  className="calendar-nav-btn"
                  aria-label="Previous week"
                >
                  ← Prev
                </button>
                <div className="calendar-nav-divider" aria-hidden />
                <button type="button" onClick={goToToday} className="calendar-nav-btn calendar-nav-btn--today">
                  Today
                </button>
                <div className="calendar-nav-divider" aria-hidden />
                <button
                  type="button"
                  onClick={() => setWeekIndex((w) => Math.min(totalWeeks - 1, w + 1))}
                  disabled={weekIndex >= totalWeeks - 1}
                  className="calendar-nav-btn"
                  aria-label="Next week"
                >
                  Next →
                </button>
                <div className="calendar-nav-divider" aria-hidden />
                <button
                  type="button"
                  onClick={() => setViewMode('month')}
                  className="calendar-nav-btn"
                >
                  Month
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="calendar-body">
        {viewMode === 'month' ? (
          <MonthGrid
            rows={monthRows}
            currentMonth={monthYear.month}
            taskMap={taskMap}
            onDayClick={drillToWeek}
          />
        ) : (
          <WeekGrid days={days} taskMap={taskMap} />
        )}
      </div>
    </div>
  )
}

function MonthGrid({
  rows,
  currentMonth,
  taskMap,
  onDayClick,
}: {
  rows: Date[][]
  currentMonth: number
  taskMap: Map<string, CalendarTask[]>
  onDayClick: (date: Date) => void
}) {
  return (
    <>
      <div className="calendar-weekday-row">
        {WEEKDAY_LABELS.map((label) => (
          <div key={label} className="calendar-weekday-label">
            {label}
          </div>
        ))}
      </div>

      <div
        className="calendar-month-grid"
        style={{ gridTemplateRows: `repeat(${rows.length}, 1fr)` }}
      >
        {rows.flat().map((date, i) => {
          const today = isToday(date)
          const isCurrentMonth = date.getMonth() === currentMonth
          const dateStr = toDateStr(date)
          const dayTasks = taskMap.get(dateStr) || []
          const doneTasks = dayTasks.filter((t) => t.done)
          const hasTasks = dayTasks.length > 0

          let cellClass = 'calendar-day-cell'
          if (today) cellClass += ' calendar-day-cell--today'
          else if (!isCurrentMonth) cellClass += ' calendar-day-cell--outside'

          return (
            <button
              key={i}
              type="button"
              onClick={() => onDayClick(date)}
              className={cellClass}
            >
              <div className="flex items-center justify-between flex-shrink-0 mb-1.5">
                <span className={today ? 'calendar-day-number--today' : 'calendar-day-number'}>
                  {date.getDate()}
                </span>
                {hasTasks && (
                  <span className="calendar-day-count">
                    {doneTasks.length}/{dayTasks.length}
                  </span>
                )}
              </div>

              {hasTasks && (
                <div className="flex-1 min-h-0 overflow-hidden space-y-0.5">
                  {dayTasks.slice(0, 3).map((task) => {
                    const color = domainColor(task.domain)
                    return (
                      <div key={task.id} className="calendar-day-task">
                        <span
                          className="calendar-day-task-dot"
                          style={{ backgroundColor: color, opacity: task.planned ? 0.45 : 1 }}
                        />
                        <span
                          className={`calendar-day-task-label ${
                            task.done
                              ? 'text-muted line-through'
                              : task.planned
                                ? 'text-primary-text/55'
                                : 'text-primary-text/75'
                          }`}
                        >
                          {task.label}
                        </span>
                      </div>
                    )
                  })}
                  {dayTasks.length > 3 && (
                    <span className="calendar-day-count">+{dayTasks.length - 3} more</span>
                  )}
                </div>
              )}
            </button>
          )
        })}
      </div>
    </>
  )
}

function WeekGrid({
  days,
  taskMap,
}: {
  days: Date[]
  taskMap: Map<string, CalendarTask[]>
}) {
  return (
    <div className="calendar-week-grid">
      {days.map((date, i) => {
        const today = isToday(date)
        const past = isPast(date)
        const header = formatDayHeader(date)
        const dayTasks = taskMap.get(toDateStr(date)) || []
        const doneTasks = dayTasks.filter((t) => t.done)
        const plannedTasks = dayTasks.filter((t) => t.planned)
        const isEmpty = dayTasks.length === 0

        let colClass = 'calendar-week-col'
        if (today) colClass += ' calendar-week-col--today'
        if (past && !today && isEmpty) colClass += ' calendar-week-col--past-empty'

        return (
          <div key={i} className={colClass}>
            <div className="calendar-week-header">
              <div className="calendar-week-day-name">{header.day}</div>
              <div className="calendar-week-date-row">
                <span className="calendar-week-date-num">{header.date}</span>
                {(header.date === 1 || i === 0) && (
                  <span className="calendar-week-date-month">{header.month}</span>
                )}
              </div>
              {dayTasks.length > 0 && (
                <div className="calendar-week-task-count">
                  {doneTasks.length}/{dayTasks.length}
                </div>
              )}
            </div>

            {today && <div className="calendar-week-today-bar" />}

            <div className="calendar-week-body">
              {isEmpty && !past && (
                <p className="calendar-week-empty">No tasks scheduled</p>
              )}
              {isEmpty && past && !today && (
                <p className="calendar-week-empty">—</p>
              )}
              {doneTasks.map((task) => (
                <TaskChip key={task.id} task={task} />
              ))}
              {plannedTasks.map((task) => (
                <TaskChip key={task.id} task={task} />
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function TaskChip({ task }: { task: CalendarTask }) {
  const color = domainColor(task.domain)
  const domainLabel = task.planned
    ? 'Planned'
    : task.domain.replace(/_/g, ' ').slice(0, 14)

  let chipClass = 'calendar-task-chip'
  if (task.planned) chipClass += ' calendar-task-chip--planned'
  if (task.done) chipClass += ' calendar-task-chip--done'

  let titleClass = 'calendar-task-chip-title'
  if (task.done) titleClass += ' calendar-task-chip-title--done'
  else if (task.planned) titleClass += ' calendar-task-chip-title--planned'

  return (
    <div className={chipClass}>
      <div
        className="calendar-task-chip-accent"
        style={{ backgroundColor: color, opacity: task.planned ? 0.45 : 1 }}
      />
      <div className={titleClass}>{task.label}</div>
      <div className="calendar-task-chip-meta">
        <span
          className="calendar-task-chip-tag"
          style={{ backgroundColor: tagBackground(color), color }}
        >
          {domainLabel}
        </span>
        {task.done && <span className="calendar-task-chip-check">✓</span>}
      </div>
    </div>
  )
}
