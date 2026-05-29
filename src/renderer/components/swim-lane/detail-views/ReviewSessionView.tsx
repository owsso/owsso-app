import { FileSearch } from 'lucide-react'
import type { ReviewSession } from '../../../../main/parser'
import { useStore } from '../../../store'
import { getDomainLane, normalizeReviewSessionDomain } from '../../../domainModel'
import { tagBackground, severityColor } from '../../../palette'
import { PanelHeader, InfoField, ChecklistItemRow } from './shared'

interface Props {
  session: ReviewSession
  onClose: () => void
}

export function ReviewSessionView({ session, onClose }: Props) {
  const tracker = useStore((s) => s.tracker)
  const domainLane = getDomainLane(normalizeReviewSessionDomain(session))
  const checklistDone = session.checklist.filter((item) => item.done).length
  const checklistTotal = session.checklist.length
  const taskStates = new Map<string, boolean>()

  for (const milestone of tracker?.milestones ?? []) {
    for (const subtask of milestone.subtasks) {
      taskStates.set(subtask.id, subtask.done)
    }
  }

  const pendingFixes = (session.fixes ?? []).filter((fix) => !fix.task_id).length
  const linkedFixes = (session.fixes ?? []).filter((fix) => !!fix.task_id).length
  const completedLinkedFixes = (session.fixes ?? []).filter((fix) => fix.task_id && taskStates.get(fix.task_id)).length

  return (
    <div className="detail-panel">
      <PanelHeader
        icon={<FileSearch size={17} strokeWidth={2} />}
        eyebrow={
          <>
            <span
              className="detail-panel-domain-tag"
              style={{
                color: domainLane.color,
                backgroundColor: tagBackground(domainLane.color),
                borderColor: `${domainLane.color}28`,
              }}
            >
              {domainLane.label}
            </span>
            <span className="detail-panel-kind-tag">{session.lane.replace(/_/g, ' ')} session</span>
          </>
        }
        title={session.title}
        subtitle={`Session ${session.status.replace(/_/g, ' ')}`}
        onClose={onClose}
      />

      <div className="detail-panel-body">
        <section className="detail-panel-section">
          <h4 className="detail-panel-section-title">Session status</h4>
          <div className="detail-panel-stat-grid">
            <InfoField label="Checklist" value={`${checklistDone}/${checklistTotal}`} accent={checklistDone > 0} />
            <InfoField
              label="Pending fixes"
              value={String(pendingFixes)}
              warn={pendingFixes > 0}
              highlight={pendingFixes > 0}
            />
            <InfoField label="Linked fixes" value={String(linkedFixes)} muted />
            <InfoField label="Completed linked" value={String(completedLinkedFixes)} muted />
          </div>
        </section>

        {session.checklist.length > 0 ? (
          <section className="detail-panel-section">
            <h4 className="detail-panel-section-title">
              Checklist
              <span className="detail-panel-section-count">
                {checklistDone}/{checklistTotal}
              </span>
            </h4>
            <div className="detail-panel-checklist">
              {session.checklist.map((item, index) => (
                <ChecklistItemRow
                  key={`${session.id}-check-${index}`}
                  label={item.label}
                  done={item.done}
                />
              ))}
            </div>
          </section>
        ) : null}

        <section className="detail-panel-section">
          <h4 className="detail-panel-section-title">
            Fixes
            <span className="detail-panel-section-count">{session.fixes.length}</span>
          </h4>
          {session.fixes.length > 0 ? (
            <div className="detail-panel-card-list">
              {session.fixes.map((fix, index) => {
                const taskDone = fix.task_id ? !!taskStates.get(fix.task_id) : false
                const fixSeverityColor = severityColor(
                  fix.severity === 'critical' ? 'critical' : fix.severity === 'major' ? 'major' : 'minor',
                )
                return (
                  <article key={`${session.id}-fix-${index}`} className="detail-panel-card">
                    <div className="detail-panel-card-top">
                      <div className="detail-panel-card-title">{fix.label}</div>
                      <span
                        className="detail-panel-status-pill"
                        style={{
                          color: fixSeverityColor,
                          backgroundColor: `${fixSeverityColor}14`,
                          borderColor: `${fixSeverityColor}28`,
                        }}
                      >
                        {fix.severity}
                      </span>
                    </div>
                    <div className="detail-panel-card-meta">
                      {fix.task_id ? (
                        <span
                          className={`detail-panel-meta-chip${
                            taskDone ? ' detail-panel-meta-chip--ok' : ' detail-panel-meta-chip--warn'
                          }`}
                        >
                          {fix.task_id} · {taskDone ? 'done' : 'open'}
                        </span>
                      ) : (
                        <span className="detail-panel-meta-chip detail-panel-meta-chip--warn">Not promoted</span>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          ) : (
            <div className="detail-panel-empty">No fixes logged in this session.</div>
          )}
        </section>
      </div>
    </div>
  )
}
