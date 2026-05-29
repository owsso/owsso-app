import { useMemo } from 'react'
import { Layers, LayoutGrid } from 'lucide-react'
import type { Milestone } from '../../../../main/parser'
import { useStore, selectMilestoneProgress } from '../../../store'
import { getDisplayDomainMeta, getMilestoneAccentColor } from '../../../domainModel'
import { tagBackground } from '../../../palette'
import { PanelHeader, InfoField, SubtaskRow } from './shared'

interface Props {
  milestone: Milestone
  onClose: () => void
}

export function MilestoneView({ milestone, onClose }: Props) {
  const tracker = useStore((s) => s.tracker)
  const setActiveTab = useStore((s) => s.setActiveTab)
  const setSelectedMilestoneId = useStore((s) => s.setSelectedMilestoneId)
  const milestones = tracker?.milestones ?? []
  const { done, total, pct } = selectMilestoneProgress(milestone)
  const displayDomain = getDisplayDomainMeta(milestone)
  const color = getMilestoneAccentColor(milestone)

  const depMilestones = useMemo(
    () =>
      milestone.dependencies
        .map((depId) => milestones.find((m) => m.id === depId))
        .filter(Boolean) as Milestone[],
    [milestone.dependencies, milestones],
  )

  const phaseLabel = milestone.phase
    .replace(/^phase_/, '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
  const hasActualTimestamps = !!(milestone.actual_start || milestone.actual_end)

  function handleOpenInKanban() {
    setSelectedMilestoneId(milestone.id)
    setActiveTab('task-board')
    onClose()
  }

  return (
    <div className="detail-panel">
      <PanelHeader
        icon={<Layers size={17} strokeWidth={2} />}
        eyebrow={
          <>
            <span
              className="detail-panel-domain-tag"
              style={{
                color,
                backgroundColor: tagBackground(color),
                borderColor: `${color}28`,
              }}
            >
              {displayDomain.label}
            </span>
            <span className="detail-panel-kind-tag">Milestone</span>
          </>
        }
        title={milestone.title}
        progress={{ label: `${done}/${total} subtasks`, pct, color }}
        onClose={onClose}
      />

      <div className="detail-panel-body">
        <section className="detail-panel-section">
          <h4 className="detail-panel-section-title">Status</h4>
          <div className="detail-panel-stat-grid">
            <InfoField label="Phase" value={phaseLabel} />
            <InfoField
              label="Key milestone"
              value={milestone.is_key_milestone ? milestone.key_milestone_label || 'Yes' : 'No'}
              muted={!milestone.is_key_milestone}
            />
            {hasActualTimestamps ? (
              <>
                <InfoField label="Started" value={milestone.actual_start || '—'} muted />
                <InfoField label="Completed" value={milestone.actual_end || '—'} muted />
              </>
            ) : null}
          </div>
        </section>

        <section className="detail-panel-section">
          <h4 className="detail-panel-section-title">
            Subtasks
            <span className="detail-panel-section-count">
              {done}/{total}
            </span>
          </h4>
          <div className="detail-panel-checklist">
            {milestone.subtasks.map((subtask) => (
              <SubtaskRow
                key={subtask.id}
                label={subtask.label}
                done={subtask.done}
                assignee={subtask.assignee}
                status={subtask.status}
              />
            ))}
          </div>
        </section>

        {depMilestones.length > 0 ? (
          <section className="detail-panel-section">
            <h4 className="detail-panel-section-title">
              Dependencies
              <span className="detail-panel-section-count">{depMilestones.length}</span>
            </h4>
            <div className="detail-panel-card-list">
              {depMilestones.map((dep) => {
                const progress = selectMilestoneProgress(dep)
                const depColor = getMilestoneAccentColor(dep)
                return (
                  <article key={dep.id} className="detail-panel-card">
                     <div className="detail-panel-card-top">
                      <div className="detail-panel-card-title">{dep.title}</div>
                      <span className="detail-panel-card-progress-label">
                        {progress.done}/{progress.total}
                      </span>
                    </div>
                    <div className="detail-panel-card-progress">
                      <div className="detail-panel-progress-track">
                        <div
                          className="detail-panel-progress-fill"
                          style={{ width: `${progress.pct}%`, backgroundColor: depColor }}
                        />
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          </section>
        ) : null}

        <section className="detail-panel-section">
          <h4 className="detail-panel-section-title">Notes</h4>
          {milestone.notes.length > 0 ? (
            <div className="detail-panel-card-list">
              {milestone.notes.map((note, index) => (
                <div key={`${milestone.id}-note-${index}`} className="detail-panel-note">
                  {note}
                </div>
              ))}
            </div>
          ) : (
            <div className="detail-panel-empty">No notes recorded.</div>
          )}
        </section>

        <div className="detail-panel-action-bar">
          <button type="button" onClick={handleOpenInKanban} className="detail-panel-action-btn">
            <LayoutGrid size={14} strokeWidth={2} />
            Open in Kanban
          </button>
        </div>
      </div>
    </div>
  )
}
