import { memo, useState, type KeyboardEvent, type MouseEvent } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Copy, Check } from 'lucide-react'
import type { Subtask } from '../../../main/parser'
import { TaskTimer } from './TaskTimer'
import { isOperatorAssignee } from '../../operator'
import {
  COMPLEXITY_PALETTE,
  EXEC_MODE_COLORS,
  EXEC_MODE_LABELS,
  PARALLEL_STYLE,
  STEP_STYLE,
  domainColor,
  getAgentTargetStyle,
  getAuditFailColor,
  getAuditPassColor,
  getColor,
  hexWithAlpha,
  tagBackground,
  useAppearanceColors,
} from '../../palette'

const TAG_CLASS = 'text-caption font-medium px-1.5 py-1 rounded tracking-wider shrink-0'

/** Neutral assignee pill — same grey tone as before, stronger opacity for contrast. */
function getAssigneeTagSurface() {
  return {
    color: getColor('--palette-olive'),
    backgroundColor: tagBackground(getColor('--theme-muted'), 0.32),
    borderColor: hexWithAlpha(getColor('--theme-border'), 0.85),
  }
}

interface TaskCardProps {
  subtask: Subtask
  domain: string
  onClick: () => void
}

export const TaskCard = memo(function TaskCard({ subtask, domain, onClick }: TaskCardProps) {
  useAppearanceColors()
  const [copied, setCopied] = useState(false)

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onClick()
    }
  }

  const handleCopyId = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation()
    navigator.clipboard.writeText(subtask.id)
      .then(() => {
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      })
      .catch((err) => {
        console.error('Failed to copy task ID: ', err)
      })
  }

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: subtask.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const domainColorValue = domainColor(domain)
  const execModeColor = EXEC_MODE_COLORS[subtask.execution_mode || 'human'] || EXEC_MODE_COLORS.human
  const isParallel = subtask.notes?.includes('🔀') ?? false
  const stepStyle = isParallel ? PARALLEL_STYLE : STEP_STYLE
  const agentTargetStyle = subtask.agent_target ? getAgentTargetStyle(subtask.agent_target) : null
  const stepLabel = subtask.priority && /^\d+$/.test(subtask.priority)
    ? (isParallel ? `🔀 #${subtask.priority}` : `#${subtask.priority}`)
    : subtask.priority
  const isInProgress = subtask.status === 'in_progress'
  const isBlocked = subtask.status === 'blocked'
  const assigneeSurface = getAssigneeTagSurface()

  // Split label into title + description if long
  const parts = subtask.label.split(/[:.–—]\s+/, 2)
  const title = parts[0]
  const description = parts.length > 1 ? subtask.label.slice(parts[0].length).replace(/^[:.–—]\s+/, '') : null

  return (
    <div
      ref={setNodeRef}
      style={{
        ...style,
        borderLeftColor: execModeColor,
        borderLeftWidth: '2px',
      }}
      {...attributes}
      {...listeners}
      role="button"
      tabIndex={0}
      aria-label={`Task: ${title}`}
      onKeyDown={handleKeyDown}
      onClick={onClick}
      className={`task-card-surface group ${
        isInProgress ? 'task-card-surface--active' : ''
      } ${isDragging ? 'task-card-surface--dragging' : ''}`}
    >
      {isInProgress && (
        <div className="absolute left-0 top-2 bottom-2 w-0.5 rounded-full bg-accent/80" />
      )}

      <button
        onClick={handleCopyId}
        onPointerDown={(e) => e.stopPropagation()}
        className="absolute top-2 right-2 p-1.5 rounded border border-border bg-surface text-muted hover:text-primary-text hover:border-accent/50 opacity-0 group-hover:opacity-100 focus:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 transition-all duration-150 shadow-sm cursor-pointer z-10"
        title="Copy task ID"
      >
        {copied ? (
          <Check size={12} className="text-on-track" />
        ) : (
          <Copy size={12} />
        )}
      </button>

      <p className="text-body text-primary-text font-semibold leading-snug break-words line-clamp-3 pr-6">{title}</p>

      {description && (
        <p className="text-tag text-muted leading-snug mt-1 break-words line-clamp-2 pr-6">{description}</p>
      )}

      {isInProgress && (
        <div className="mt-2" onPointerDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
          <TaskTimer taskId={subtask.id} compact />
        </div>
      )}

      <div className="mt-2 flex items-center gap-1.5">
        {isInProgress && (
          <span className="task-card-status text-accent">In progress</span>
        )}
        {isBlocked && (
          <span className="task-card-status text-behind">Blocked</span>
        )}
        {!isInProgress && !isBlocked && subtask.status === 'review' && (
          <span className="task-card-status text-muted">In review</span>
        )}
        {!isInProgress && !isBlocked && subtask.status === 'done' && (
          <span className="task-card-status text-on-track">Done</span>
        )}
      </div>

      <div className="mt-2 hidden group-hover:flex flex-wrap items-center gap-0.5">
        <span
          className={TAG_CLASS}
          style={{ color: domainColorValue, backgroundColor: tagBackground(domainColorValue) }}
        >
          {domain.replace(/_/g, ' ').toUpperCase()}
        </span>
        {subtask.agent_target && agentTargetStyle && (
          <span
            className={`${TAG_CLASS} font-mono max-w-full truncate`}
            style={{ color: agentTargetStyle.color, backgroundColor: agentTargetStyle.bg }}
            title={`Studio agent: ${subtask.agent_target}`}
          >
            @{subtask.agent_target}
          </span>
        )}
        {subtask.audit_results && (
          <span
            className={TAG_CLASS}
            style={{
              color: subtask.audit_results.pass ? getAuditPassColor() : getAuditFailColor(),
              backgroundColor: tagBackground(subtask.audit_results.pass ? getAuditPassColor() : getAuditFailColor()),
            }}
            title={
              subtask.audit_results.pass
                ? `Audit passed (${subtask.audit_results.items.filter((i) => i.status === 'pass').length}/12)`
                : `Audit failed: ${subtask.audit_results.items.filter((i) => i.status === 'fail').map((i) => i.id).join(', ')}`
            }
          >
            {subtask.audit_results.pass ? '✓ AUDIT' : '✗ AUDIT'}
          </span>
        )}
        {subtask.complexity && COMPLEXITY_PALETTE[subtask.complexity] && (
          <span
            className={`${TAG_CLASS} flex items-center justify-center`}
            style={{
              color: COMPLEXITY_PALETTE[subtask.complexity].color,
              backgroundColor: tagBackground(COMPLEXITY_PALETTE[subtask.complexity].color, 0.13),
            }}
            title={`Complexity: ${subtask.complexity}`}
          >
            {COMPLEXITY_PALETTE[subtask.complexity].label}
          </span>
        )}
        {subtask.execution_mode && EXEC_MODE_LABELS[subtask.execution_mode] && (
          <span
            className={TAG_CLASS}
            style={{ color: execModeColor, backgroundColor: tagBackground(execModeColor) }}
            title={`Execution mode: ${subtask.execution_mode}`}
          >
            {EXEC_MODE_LABELS[subtask.execution_mode]}
          </span>
        )}
        <span
          className={TAG_CLASS}
          style={{ color: stepStyle.color, backgroundColor: stepStyle.bg }}
          title={`Parallel wave: ${stepLabel}`}
        >
          {stepLabel}
        </span>
      </div>

      {/* Blocker bar */}
      {isBlocked && subtask.blocked_reason && (
        <div className="mt-1.5 px-1.5 py-1 rounded bg-behind/10 border border-behind/20">
          <span className="text-caption text-behind leading-snug break-words">{subtask.blocked_reason}</span>
        </div>
      )}

      {/* Bottom row: assignee */}
      {subtask.assignee && (
        <div className="flex items-center justify-end mt-2 gap-1 flex-wrap min-w-0">
          <span
            className={`${TAG_CLASS} rounded-full truncate max-w-full border`}
            style={{
              color: assigneeSurface.color,
              backgroundColor: assigneeSurface.backgroundColor,
              borderColor: assigneeSurface.borderColor,
            }}
          >
            {subtask.assignee}
            {!isOperatorAssignee(subtask.assignee) && (
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-on-track ml-1 animate-pulse" />
            )}
          </span>
        </div>
      )}
    </div>
  )
})
