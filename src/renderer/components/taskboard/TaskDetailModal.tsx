import { useState, useEffect } from 'react'
import { X, Copy, Check, ListTodo, User, Bot, UsersRound, History } from 'lucide-react'
import { useStore } from '../../store'
import { OPERATOR_NAME } from '../../operator'
import type { Subtask, Agent, AgentLogEntry } from '../../../main/parser'
import { assertTaskCompletionAllowed } from '../../lib/taskGates'
import { TaskTimer } from './TaskTimer'
import {
  domainColor,
  execModeColor,
  getAgentTargetStyle,
  getAuditPassColor,
  getProgressDefaultColor,
  kanbanColor,
  PARALLEL_STYLE,
  STEP_STYLE,
  tagBackground,
  useAppearanceColors,
} from '../../palette'

type TabId = 'details' | 'history'

const EXEC_MODES = [
  { mode: 'human' as const, label: 'Human', Icon: User },
  { mode: 'agent' as const, label: 'Agent', Icon: Bot },
  { mode: 'pair' as const, label: 'Pair', Icon: UsersRound },
]

function formatDomainLabel(domain: string): string {
  return domain.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

function formatStatusLabel(status: string): string {
  return status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

interface TaskDetailModalProps {
  subtask: Subtask
  milestoneId: string
  milestoneTitle: string
  domain: string
  onClose: () => void
  onSwitchToSwimLane?: () => void
}

export function TaskDetailModal({
  subtask,
  milestoneId,
  milestoneTitle,
  domain,
  onClose,
  onSwitchToSwimLane,
}: TaskDetailModalProps) {
  useAppearanceColors()
  const tracker = useStore((s) => s.tracker)
  const updateTracker = useStore((s) => s.updateTracker)

  const [activeTab, setActiveTab] = useState<TabId>('details')
  const [status, setStatus] = useState(subtask.status)
  const [assignee, setAssignee] = useState(subtask.assignee || '')
  const [priority, setPriority] = useState(subtask.priority)
  const [isBlocked, setIsBlocked] = useState(subtask.status === 'blocked')
  const [blockedReason, setBlockedReason] = useState(subtask.blocked_reason || '')
  const [notes, setNotes] = useState(subtask.notes || '')
  const [executionMode, setExecutionMode] = useState<Subtask['execution_mode']>(subtask.execution_mode || 'human')
  const [copied, setCopied] = useState(false)
  const [gateError, setGateError] = useState<string | null>(null)

  useEffect(() => {
    setStatus(subtask.status)
    setAssignee(subtask.assignee || '')
    setPriority(subtask.priority)
    setIsBlocked(subtask.status === 'blocked')
    setBlockedReason(subtask.blocked_reason || '')
    setNotes(subtask.notes || '')
    setExecutionMode(subtask.execution_mode || 'human')
  }, [subtask.status, subtask.assignee, subtask.priority, subtask.notes, subtask.blocked_reason, subtask.execution_mode])

  const agents: Agent[] = tracker?.agents || []
  const agentLog: AgentLogEntry[] = tracker?.agent_log || []
  const domainColorValue = domainColor(domain)
  const execColor = execModeColor(executionMode || 'human')
  const statusColor = kanbanColor(status)

  const currentMs = tracker?.milestones.find((ms) => ms.id === milestoneId)
  const dependentMilestones = tracker?.milestones.filter((m) => currentMs?.dependencies.includes(m.id)) || []
  const siblings = currentMs?.subtasks.filter((s) => s.id !== subtask.id) || []

  const REVIEW_CYCLE_ACTIONS = ['task_submitted_for_review', 'revision_requested', 'task_approved']
  const taskHistory = agentLog.filter(
    (entry) => entry.target_id === subtask.id && REVIEW_CYCLE_ACTIONS.includes(entry.action),
  )

  useEffect(() => {
    if (isBlocked && status !== 'blocked') setStatus('blocked')
    if (!isBlocked && status === 'blocked') setStatus('todo')
  }, [isBlocked, status])

  function doSave() {
    if ((status === 'done' || status === 'review') && tracker) {
      const blocked = assertTaskCompletionAllowed(
        tracker,
        subtask.id,
        milestoneId,
        status === 'done' ? 'done' : 'review',
      )
      if (blocked) {
        setGateError(blocked)
        return
      }
    }
    setGateError(null)

    updateTracker((draft) => {
      const milestone = draft.milestones.find((m) => m.id === milestoneId)
      if (!milestone) return
      const task = milestone.subtasks.find((s) => s.id === subtask.id)
      if (!task) return

      task.assignee = assignee || null
      task.priority = priority
      task.notes = notes || null
      task.execution_mode = executionMode

      if (isBlocked) {
        task.status = 'blocked'
        task.done = false
        task.blocked_by = 'operator'
        task.blocked_reason = blockedReason || null
      } else {
        task.status = status
        task.done = status === 'done'
        task.blocked_by = null
        task.blocked_reason = null
      }

      if (status === 'done' && !task.completed_at) {
        task.completed_at = new Date().toISOString()
        task.completed_by = assignee || OPERATOR_NAME
      }
      if (status !== 'done') {
        task.completed_at = null
        task.completed_by = null
      }
    })
  }

  function handleSave() {
    doSave()
    onClose()
  }

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  const TABS: { id: TabId; label: string; count?: number }[] = [
    { id: 'details', label: 'Details' },
    { id: 'history', label: 'History', count: taskHistory.length || undefined },
  ]

  return (
    <div className="task-modal-backdrop" onClick={onClose} role="presentation">
      <div
        className="task-modal-sheet"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-modal-title"
      >
        <header className="task-modal-header">
          <div className="task-modal-header-top">
            <div className="flex items-start gap-3 min-w-0 flex-1">
              <div className="task-modal-header-icon">
                <ListTodo size={17} strokeWidth={2} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="task-modal-eyebrow">
                  <span
                    className="task-modal-domain-tag"
                    style={{
                      color: domainColorValue,
                      backgroundColor: tagBackground(domainColorValue),
                      borderColor: `${domainColorValue}28`,
                    }}
                  >
                    {formatDomainLabel(domain)}
                  </span>
                  {priority && /^\d+$/.test(priority) ? (
                    <span
                      className="task-modal-meta-tag"
                      style={{
                        color: notes?.includes('🔀') ? PARALLEL_STYLE.color : STEP_STYLE.color,
                        backgroundColor: notes?.includes('🔀') ? PARALLEL_STYLE.bg : STEP_STYLE.bg,
                        borderColor: `${notes?.includes('🔀') ? PARALLEL_STYLE.color : STEP_STYLE.color}28`,
                      }}
                    >
                      {notes?.includes('🔀') ? `Parallel #${priority}` : `Step #${priority}`}
                    </span>
                  ) : null}
                  <span
                    className="task-modal-meta-tag"
                    style={{
                      color: execColor,
                      backgroundColor: tagBackground(execColor),
                      borderColor: `${execColor}28`,
                    }}
                  >
                    {EXEC_MODES.find((m) => m.mode === executionMode)?.label ?? 'Human'}
                  </span>
                </div>
                <h3 id="task-modal-title" className="task-modal-title">
                  {subtask.label}
                </h3>
                <div className="task-modal-id-row">
                  <span className="task-modal-id">{subtask.id}</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(subtask.id)
                      setCopied(true)
                      setTimeout(() => setCopied(false), 1500)
                    }}
                    className="task-modal-copy-btn"
                    title="Copy task ID"
                    aria-label="Copy task ID"
                  >
                    {copied ? <Check size={12} strokeWidth={2} /> : <Copy size={12} strokeWidth={2} />}
                  </button>
                </div>
              </div>
            </div>
            <button type="button" onClick={onClose} className="settings-close-btn flex-shrink-0" aria-label="Close">
              <X size={16} strokeWidth={2} />
            </button>
          </div>

          <div className="task-modal-tabs">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`task-modal-tab${activeTab === tab.id ? ' task-modal-tab--active' : ''}`}
              >
                {tab.label}
                {tab.count ? <span className="task-modal-tab-count">{tab.count}</span> : null}
              </button>
            ))}
          </div>
        </header>

        <div className="task-modal-body">
          {activeTab === 'details' ? (
            <DetailsTab
              taskId={subtask.id}
              status={status}
              setStatus={setStatus}
              assignee={assignee}
              setAssignee={setAssignee}
              priority={priority}
              setPriority={setPriority}
              isBlocked={isBlocked}
              setIsBlocked={setIsBlocked}
              blockedReason={blockedReason}
              setBlockedReason={setBlockedReason}
              notes={notes}
              setNotes={setNotes}
              executionMode={executionMode}
              setExecutionMode={setExecutionMode}
              agentTarget={subtask.agent_target}
              agents={agents}
              dependentMilestones={dependentMilestones}
              siblings={siblings}
              milestoneTitle={milestoneTitle}
              onSwitchToSwimLane={onSwitchToSwimLane}
              onClose={onClose}
            />
          ) : (
            <HistoryTab taskHistory={taskHistory} domainColor={domainColorValue} />
          )}
        </div>

        <footer className="task-modal-footer">
          {gateError ? (
            <div className="task-modal-gate-error" role="alert">
              {gateError}
            </div>
          ) : null}
          <div className="task-modal-footer-status">
            Status{' '}
            <span
              className="detail-panel-status-pill"
              style={{
                color: statusColor,
                backgroundColor: `${statusColor}14`,
                borderColor: `${statusColor}28`,
                marginLeft: '0.375rem',
              }}
            >
              <span className="detail-panel-status-dot" style={{ backgroundColor: statusColor }} />
              {formatStatusLabel(status)}
            </span>
          </div>
          <div className="task-modal-footer-actions">
            <button type="button" onClick={onClose} className="task-modal-btn task-modal-btn--ghost">
              Cancel
            </button>
            <button type="button" onClick={handleSave} className="task-modal-btn task-modal-btn--primary">
              Save changes
            </button>
          </div>
        </footer>
      </div>
    </div>
  )
}

function DetailsTab({
  taskId,
  status,
  setStatus,
  assignee,
  setAssignee,
  priority,
  setPriority,
  isBlocked,
  setIsBlocked,
  blockedReason,
  setBlockedReason,
  notes,
  setNotes,
  executionMode,
  setExecutionMode,
  agentTarget,
  agents,
  dependentMilestones,
  siblings,
  milestoneTitle,
  onSwitchToSwimLane,
  onClose,
}: {
  taskId: string
  status: Subtask['status']
  setStatus: (v: Subtask['status']) => void
  assignee: string
  setAssignee: (v: string) => void
  priority: Subtask['priority']
  setPriority: (v: Subtask['priority']) => void
  isBlocked: boolean
  setIsBlocked: (v: boolean) => void
  blockedReason: string
  setBlockedReason: (v: string) => void
  notes: string
  setNotes: (v: string) => void
  executionMode: Subtask['execution_mode']
  setExecutionMode: (v: Subtask['execution_mode']) => void
  agentTarget: string | null
  agents: Agent[]
  dependentMilestones: { id: string; title: string; subtasks: Subtask[] }[]
  siblings: Subtask[]
  milestoneTitle: string
  onSwitchToSwimLane?: () => void
  onClose: () => void
}) {
  const agentTargetStyle = agentTarget ? getAgentTargetStyle(agentTarget) : null

  return (
    <div>
      <div className="mb-4">
        <TaskTimer taskId={taskId} />
      </div>
      <div className="task-modal-form-grid">
        <div className="task-modal-field">
          <label className="task-modal-label" htmlFor="task-status">
            Status
          </label>
          <select
            id="task-status"
            value={status}
            onChange={(e) => {
              const v = e.target.value as Subtask['status']
              setStatus(v)
              if (v === 'blocked') setIsBlocked(true)
              else setIsBlocked(false)
            }}
            className="task-modal-select"
          >
            <option value="todo">To do</option>
            <option value="in_progress">In progress</option>
            <option value="review">Review</option>
            <option value="done">Done</option>
            <option value="blocked">Blocked</option>
          </select>
        </div>

        <div className="task-modal-field">
          <label className="task-modal-label" htmlFor="task-step">
            Step (within week)
          </label>
          <div className="flex items-center gap-2">
            <input
              id="task-step"
              type="number"
              min="1"
              max="20"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="task-modal-input task-modal-input--step"
            />
            {notes?.includes('🔀') ? (
              <span
                className="task-modal-meta-tag"
                style={{
                  color: PARALLEL_STYLE.color,
                  backgroundColor: PARALLEL_STYLE.bg,
                  borderColor: `${PARALLEL_STYLE.color}28`,
                }}
              >
                Parallel
              </span>
            ) : null}
          </div>
        </div>

        <div className="task-modal-field">
          <label className="task-modal-label" htmlFor="task-assignee">
            Assignee
          </label>
          <select
            id="task-assignee"
            value={assignee}
            onChange={(e) => setAssignee(e.target.value)}
            className="task-modal-select"
          >
            <option value="">Unassigned</option>
            <option value={OPERATOR_NAME}>{OPERATOR_NAME}</option>
            {agents.map((a) => (
              <option key={a.id} value={a.name}>
                {a.name}
              </option>
            ))}
          </select>
        </div>

        <div className="task-modal-field">
          <span className="task-modal-label">Execution mode</span>
          <div className="task-modal-segmented">
            {EXEC_MODES.map(({ mode, label, Icon }) => {
              const color = execModeColor(mode)
              const isActive = executionMode === mode
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setExecutionMode(mode)}
                  className={`task-modal-segment${isActive ? ' task-modal-segment--active' : ''}`}
                  style={{ color }}
                >
                  <Icon size={12} strokeWidth={2} />
                  {label}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {agentTarget && agentTargetStyle ? (
        <section className="task-modal-section">
          <span className="task-modal-label">Studio agent</span>
          <div
            className="task-modal-agent-banner"
            style={{
              color: agentTargetStyle.color,
              backgroundColor: agentTargetStyle.bg,
              borderColor: `${agentTargetStyle.color}40`,
            }}
          >
            @{agentTarget}
          </div>
          <p className="task-modal-agent-hint">
            Set in <code>docs/roadmap.md</code> via <code>@agent:{agentTarget}</code>
          </p>
        </section>
      ) : null}

      <section className="task-modal-section">
        <div className={`task-modal-blocked${isBlocked ? ' task-modal-blocked--active' : ''}`}>
          <label className="task-modal-blocked-toggle">
            <input
              type="checkbox"
              checked={isBlocked}
              onChange={(e) => setIsBlocked(e.target.checked)}
              className="task-modal-checkbox"
            />
            <span className="task-modal-label">Blocked</span>
          </label>
          {isBlocked ? (
            <input
              type="text"
              value={blockedReason}
              onChange={(e) => setBlockedReason(e.target.value)}
              placeholder="Reason for block…"
              className="task-modal-input"
              style={{ marginTop: '0.5625rem' }}
            />
          ) : null}
        </div>
      </section>

      {dependentMilestones.length > 0 ? (
        <section className="task-modal-section">
          <span className="task-modal-label">Depends on</span>
          <div className="space-y-2">
            {dependentMilestones.map((m) => {
              const done = m.subtasks.filter((s) => s.done).length
              const total = m.subtasks.length
              const pct = total > 0 ? Math.round((done / total) * 100) : 0
              const allDone = done === total
              return (
                <div key={m.id} className="task-modal-dependency">
                  <span style={{ color: allDone ? getAuditPassColor() : '#867461', fontSize: '11px' }}>
                    {allDone ? '✓' : '○'}
                  </span>
                  <span className="task-modal-dependency-title">{m.title}</span>
                  <div className="task-modal-dependency-track">
                    <div
                      className="detail-panel-progress-fill"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: allDone ? getAuditPassColor() : getProgressDefaultColor(),
                      }}
                    />
                  </div>
                  <span className="task-modal-dependency-count">
                    {done}/{total}
                  </span>
                </div>
              )
            })}
          </div>
        </section>
      ) : null}

      {siblings.length > 0 ? (
        <section className="task-modal-section">
          <span className="task-modal-label">
            Sibling tasks ({siblings.filter((s) => s.done).length}/{siblings.length} done)
          </span>
          <div className="detail-panel-checklist task-modal-siblings">
            {siblings.map((s) => (
              <div
                key={s.id}
                className={`detail-panel-task-row${s.done ? ' detail-panel-task-row--done' : ''}`}
              >
                <div className={`detail-panel-task-check${s.done ? ' detail-panel-task-check--done' : ''}`}>
                  {s.done ? (
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                      <path
                        d="M2 5.5L4 7.5L8 3"
                        stroke={getAuditPassColor()}
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ) : null}
                </div>
                <div className={`detail-panel-task-label${s.done ? ' detail-panel-task-label--done' : ''}`}>
                  {s.label}
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="task-modal-section">
        <label className="task-modal-label" htmlFor="task-notes">
          Notes
        </label>
        <textarea
          id="task-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          placeholder="Add notes, context, blockers…"
          className="task-modal-textarea"
        />
      </section>

      <div className="task-modal-milestone">
        <div>
          <div className="task-modal-milestone-label">Milestone</div>
          <div className="task-modal-milestone-title">{milestoneTitle}</div>
        </div>
        {onSwitchToSwimLane ? (
          <button
            type="button"
            onClick={() => {
              onSwitchToSwimLane()
              onClose()
            }}
            className="task-modal-link"
          >
            View in Swim Lane →
          </button>
        ) : null}
      </div>
    </div>
  )
}

function HistoryTab({
  taskHistory,
  domainColor,
}: {
  taskHistory: AgentLogEntry[]
  domainColor: string
}) {
  if (taskHistory.length === 0) {
    return (
      <div className="task-modal-history-empty">
        <div className="task-modal-history-empty-icon">
          <History size={18} strokeWidth={2} />
        </div>
        <p className="task-modal-history-empty-title">No execution history yet</p>
        <p className="task-modal-history-empty-text">
          Run this task to see agent actions, file changes, and results here.
        </p>
      </div>
    )
  }

  return (
    <div>
      {taskHistory.map((entry) => (
        <article key={entry.id} className="task-modal-history-card">
          <div className="task-modal-history-top">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="task-modal-domain-tag"
                style={{ color: domainColor, backgroundColor: tagBackground(domainColor), borderColor: `${domainColor}28` }}
              >
                {entry.agent_id}
              </span>
              <span className="task-modal-history-action">{entry.action.replace(/_/g, ' ')}</span>
            </div>
            <time className="task-modal-history-time">
              {new Date(entry.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}{' '}
              {new Date(entry.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </time>
          </div>
          <p className="task-modal-history-desc">{entry.description}</p>
          {entry.tags.length > 0 ? (
            <div className="task-modal-history-tags">
              {entry.tags.map((tag) => (
                <span key={tag} className="detail-panel-meta-chip">
                  {tag}
                </span>
              ))}
            </div>
          ) : null}
        </article>
      ))}
    </div>
  )
}
