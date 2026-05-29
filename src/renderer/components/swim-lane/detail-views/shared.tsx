import { X } from 'lucide-react'
import { getAuditPassColor, kanbanColor, qaColor } from '../../../palette'
import type { ReviewSession } from '../../../main/parser'

export function statusMeta(status: string): { label: string; color: string } {
  const labels: Record<string, string> = {
    todo: 'TO DO',
    in_progress: 'IN PROGRESS',
    review: 'REVIEW',
    done: 'DONE',
    blocked: 'BLOCKED',
  }
  return { label: labels[status] ?? status.toUpperCase(), color: kanbanColor(status) }
}

export function CloseButton({ onClose }: { onClose: () => void }) {
  return (
    <button
      type="button"
      onClick={onClose}
      className="settings-close-btn flex-shrink-0"
      aria-label="Close panel"
    >
      <X size={16} strokeWidth={2} />
    </button>
  )
}

export function PanelHeader({
  icon,
  eyebrow,
  title,
  subtitle,
  progress,
  onClose,
}: {
  icon: React.ReactNode
  eyebrow: React.ReactNode
  title: string
  subtitle?: string
  progress?: { label: string; pct: number; color: string }
  onClose: () => void
}) {
  return (
    <header className="detail-panel-header">
      <div className="detail-panel-header-top">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <div className="detail-panel-header-icon">{icon}</div>
          <div className="min-w-0 flex-1">
            <div className="detail-panel-eyebrow">{eyebrow}</div>
            <h3 className="detail-panel-title">{title}</h3>
            {subtitle ? <p className="detail-panel-subtitle">{subtitle}</p> : null}
          </div>
        </div>
        <CloseButton onClose={onClose} />
      </div>

      {progress ? (
        <div className="detail-panel-progress">
          <div className="detail-panel-progress-meta">
            <span className="detail-panel-progress-label">{progress.label}</span>
            <span className="detail-panel-progress-value" style={{ color: progress.color }}>
              {progress.pct}%
            </span>
          </div>
          <div className="detail-panel-progress-track">
            <div
              className="detail-panel-progress-fill"
              style={{ width: `${progress.pct}%`, backgroundColor: progress.color }}
            />
          </div>
        </div>
      ) : null}
    </header>
  )
}

export function ChecklistItemRow({
  label,
  done,
  completedAt,
}: {
  label: string
  done: boolean
  completedAt?: string | null
}) {
  return (
    <div className={`detail-panel-task-row${done ? ' detail-panel-task-row--done' : ''}`}>
      <div className={`detail-panel-task-check${done ? ' detail-panel-task-check--done' : ''}`}>
        {done && (
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
            <path
              d="M2 5.5L4 7.5L8 3"
              stroke={getAuditPassColor()}
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className={`detail-panel-task-label${done ? ' detail-panel-task-label--done' : ''}`}>
          {label}
        </div>
        {completedAt ? (
          <div className="detail-panel-item-date">
            <span className="detail-panel-meta-chip detail-panel-meta-chip--ok">
              Completed{' '}
              {new Date(completedAt).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </span>
          </div>
        ) : null}
      </div>
    </div>
  )
}

export function SubtaskRow({
  label,
  done,
  assignee,
  status,
}: {
  label: string
  done: boolean
  assignee?: string | null
  status: string
}) {
  const statusInfo = statusMeta(status)
  return (
    <div className={`detail-panel-task-row${done ? ' detail-panel-task-row--done' : ''}`}>
      <div className={`detail-panel-task-check${done ? ' detail-panel-task-check--done' : ''}`}>
        {done && (
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
            <path
              d="M2 5.5L4 7.5L8 3"
              stroke={getAuditPassColor()}
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className={`detail-panel-task-label${done ? ' detail-panel-task-label--done' : ''}`}>
          {label}
        </div>
        {(assignee || status) && (
          <div className="detail-panel-task-tags">
            {assignee ? <span className="detail-panel-assignee">{assignee}</span> : null}
            <span
              className="detail-panel-status-pill"
              style={{
                color: statusInfo.color,
                backgroundColor: `${statusInfo.color}14`,
                borderColor: `${statusInfo.color}28`,
              }}
            >
              {statusInfo.label}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

export function InfoField({
  label,
  value,
  muted = false,
  accent = false,
  warn = false,
  highlight = false,
}: {
  label: string
  value: string
  muted?: boolean
  accent?: boolean
  warn?: boolean
  highlight?: boolean
}) {
  const valueClass = [
    'detail-panel-stat-value',
    muted ? 'detail-panel-stat-value--muted' : '',
    accent ? 'detail-panel-stat-value--accent' : '',
    warn ? 'detail-panel-stat-value--warn' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={`detail-panel-stat${highlight ? ' detail-panel-stat--highlight' : ''}`}>
      <span className="detail-panel-stat-label">{label}</span>
      <span className={valueClass}>{value}</span>
    </div>
  )
}

export function sessionStatusMeta(session: {
  status: ReviewSession['status']
  pendingFixes: number
}): { label: string; tone: 'pass' | 'fail' | 'untested' } {
  if (session.pendingFixes > 0) return { label: 'Needs fixes', tone: 'fail' }
  if (session.status === 'done') return { label: 'Done', tone: 'pass' }
  if (session.status === 'in_progress') return { label: 'In progress', tone: 'untested' }
  return { label: 'Not started', tone: 'untested' }
}

export function StatusChip({ label, status }: { label: string; status: 'untested' | 'pass' | 'fail' }) {
  const color = status === 'pass' ? qaColor('pass') : status === 'fail' ? qaColor('fail') : qaColor('untested')
  return (
    <span
      className="detail-panel-status-pill"
      style={{
        color,
        backgroundColor: `${color}14`,
        borderColor: `${color}28`,
      }}
    >
      <span className="detail-panel-status-dot" style={{ backgroundColor: color }} />
      {label}
    </span>
  )
}
