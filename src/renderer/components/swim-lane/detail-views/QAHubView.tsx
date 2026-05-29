import { ShieldCheck } from 'lucide-react'
import { useStore } from '../../../store'
import { getDomainLane } from '../../../domainModel'
import { tagBackground, qaColor, getAuditPassColor } from '../../../palette'
import { getQAHubSnapshot } from '../../../qaHubModel'
import { CloseButton, InfoField, StatusChip, statusMeta } from './shared'

interface Props {
  onClose: () => void
}

function sessionStatusMeta(session: {
  status: string
  pendingFixes: number
}): { label: string; tone: 'pass' | 'fail' | 'untested' } {
  if (session.pendingFixes > 0) return { label: 'Needs fixes', tone: 'fail' }
  if (session.status === 'done') return { label: 'Done', tone: 'pass' }
  if (session.status === 'in_progress') return { label: 'In progress', tone: 'untested' }
  return { label: 'Not started', tone: 'untested' }
}

export function QAHubView({ onClose }: Props) {
  const tracker = useStore((s) => s.tracker)
  if (!tracker) return null

  const snapshot = getQAHubSnapshot(tracker)
  const launchLane = getDomainLane('ship_and_operate')
  const debugMilestone = tracker.milestones.find((milestone) => milestone.id === 'debug_review')

  return (
    <div className="detail-panel">
      <header className="detail-panel-header">
        <div className="detail-panel-header-top">
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <div className="detail-panel-header-icon">
              <ShieldCheck size={17} strokeWidth={2} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="detail-panel-eyebrow">
                <span
                  className="detail-panel-domain-tag"
                  style={{
                    color: launchLane.color,
                    backgroundColor: tagBackground(launchLane.color),
                    borderColor: `${launchLane.color}28`,
                  }}
                >
                  {launchLane.label}
                </span>
                <span className="detail-panel-kind-tag">QA Hub</span>
              </div>
              <h3 className="detail-panel-title">QA</h3>
              <p className="detail-panel-subtitle">
                Review sessions, promoted fixes, and QA verification in one place.
              </p>
            </div>
          </div>
          <CloseButton onClose={onClose} />
        </div>

        <div className="detail-panel-progress">
          <div className="detail-panel-progress-meta">
            <span className="detail-panel-progress-label">
              {snapshot.debugTaskDone}/{snapshot.debugTaskTotal} debug tasks
            </span>
            <span className="detail-panel-progress-value" style={{ color: snapshot.color }}>
              {snapshot.progressPct}%
            </span>
          </div>
          <div className="detail-panel-progress-track">
            <div
              className="detail-panel-progress-fill"
              style={{ width: `${snapshot.progressPct}%`, backgroundColor: snapshot.color }}
            />
          </div>
        </div>
      </header>

      <div className="detail-panel-body">
        <section className="detail-panel-section">
          <h4 className="detail-panel-section-title">QA status</h4>
          <div className="detail-panel-stat-grid">
            <InfoField label="Review sessions" value={String(snapshot.reviewSessionCount)} />
            <InfoField label="QA groups" value={String(snapshot.qaGroupCount)} />
            <InfoField
              label="Pending fixes"
              value={String(snapshot.pendingFixes)}
              warn={snapshot.pendingFixes > 0}
              highlight={snapshot.pendingFixes > 0}
            />
            <InfoField label="Promoted fixes" value={String(snapshot.linkedFixes)} muted />
            <InfoField
              label="Verified use cases"
              value={`${snapshot.verifiedUseCases}/${snapshot.builtUseCases || snapshot.totalUseCases}`}
              accent={snapshot.verifiedUseCases > 0}
            />
            <InfoField
              label="Failing use cases"
              value={String(snapshot.failedUseCases)}
              warn={snapshot.failedUseCases > 0}
              highlight={snapshot.failedUseCases > 0}
            />
          </div>
        </section>

        <section className="detail-panel-section">
          <h4 className="detail-panel-section-title">
            Review sessions
            <span className="detail-panel-section-count">{snapshot.sessionSummaries.length}</span>
          </h4>
          <div className="detail-panel-card-list">
            {snapshot.sessionSummaries.map((session) => {
              const status = sessionStatusMeta(session)
              const checklistPct =
                session.checklistTotal > 0
                  ? Math.round((session.checklistDone / session.checklistTotal) * 100)
                  : 0

              return (
                <article key={session.id} className="detail-panel-card">
                  <div className="detail-panel-card-top">
                    <div className="detail-panel-card-title">{session.title}</div>
                    <StatusChip label={status.label} status={status.tone} />
                  </div>

                  <div className="detail-panel-card-progress">
                    <div className="detail-panel-card-progress-meta">
                      <span className="detail-panel-card-progress-label">Checklist</span>
                      <span className="detail-panel-card-progress-label">
                        {session.checklistDone}/{session.checklistTotal}
                      </span>
                    </div>
                    <div className="detail-panel-progress-track">
                      <div
                        className="detail-panel-progress-fill"
                        style={{
                          width: `${checklistPct}%`,
                          backgroundColor:
                            session.status === 'done' ? qaColor('pass') : launchLane.color,
                        }}
                      />
                    </div>
                  </div>

                  <div className="detail-panel-card-meta">
                    <span
                      className={`detail-panel-meta-chip${
                        session.pendingFixes > 0 ? ' detail-panel-meta-chip--warn' : ''
                      }`}
                    >
                      {session.pendingFixes} pending fixes
                    </span>
                    <span className="detail-panel-meta-chip">
                      {session.completedLinkedFixes}/{session.linkedFixes} promoted done
                    </span>
                  </div>
                </article>
              )
            })}
          </div>
        </section>

        <section className="detail-panel-section">
          <h4 className="detail-panel-section-title">
            QA groups
            <span className="detail-panel-section-count">{snapshot.groupSummaries.length}</span>
          </h4>
          <div className="detail-panel-card-list">
            {snapshot.groupSummaries.map((group) => {
              const verifyPct =
                group.built > 0 ? Math.round((group.verified / group.built) * 100) : 0
              const groupColor =
                group.failed > 0
                  ? qaColor('fail')
                  : group.verified === group.built && group.built > 0
                    ? qaColor('pass')
                    : launchLane.color

              return (
                <article key={group.id} className="detail-panel-card">
                  <div className="detail-panel-card-top">
                    <div className="detail-panel-card-title">{group.name}</div>
                    <span className="detail-panel-card-progress-label">
                      {group.verified}/{group.built || group.total}
                    </span>
                  </div>

                  <div className="detail-panel-card-progress">
                    <div className="detail-panel-card-progress-meta">
                      <span className="detail-panel-card-progress-label">Verification</span>
                      <span className="detail-panel-card-progress-label">{verifyPct}%</span>
                    </div>
                    <div className="detail-panel-progress-track">
                      <div
                        className="detail-panel-progress-fill"
                        style={{ width: `${verifyPct}%`, backgroundColor: groupColor }}
                      />
                    </div>
                  </div>

                  <div className="detail-panel-card-meta">
                    <span className="detail-panel-meta-chip">
                      {group.built}/{group.total} built
                    </span>
                    <span
                      className={`detail-panel-meta-chip${
                        group.pending > 0 ? '' : ' detail-panel-meta-chip--ok'
                      }`}
                    >
                      {group.pending} pending
                    </span>
                    <span
                      className={`detail-panel-meta-chip${
                        group.failed > 0 ? ' detail-panel-meta-chip--warn' : ''
                      }`}
                    >
                      {group.failed} failing
                    </span>
                  </div>
                </article>
              )
            })}
          </div>
        </section>

        {debugMilestone && (
          <section className="detail-panel-section">
            <h4 className="detail-panel-section-title">
              {debugMilestone.title}
              <span className="detail-panel-section-count">
                {snapshot.debugTaskDone}/{snapshot.debugTaskTotal}
              </span>
            </h4>
            <div className="detail-panel-card-list">
              {debugMilestone.subtasks.map((subtask) => {
                const statusInfo = statusMeta(subtask.status)
                return (
                  <div
                    key={subtask.id}
                    className={`detail-panel-task-row${subtask.done ? ' detail-panel-task-row--done' : ''}`}
                  >
                    <div
                      className={`detail-panel-task-check${
                        subtask.done ? ' detail-panel-task-check--done' : ''
                      }`}
                    >
                      {subtask.done && (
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
                      <div
                        className={`detail-panel-task-label${
                          subtask.done ? ' detail-panel-task-label--done' : ''
                        }`}
                      >
                        {subtask.label}
                      </div>
                      <div className="detail-panel-task-tags">
                        {subtask.assignee && (
                          <span className="detail-panel-assignee">{subtask.assignee}</span>
                        )}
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
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
