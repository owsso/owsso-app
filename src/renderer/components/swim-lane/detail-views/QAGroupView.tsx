import { ShieldCheck } from 'lucide-react'
import type { QAGroup } from '../../../../main/parser'
import { getDomainLane, normalizeQAGroupDomain } from '../../../domainModel'
import { tagBackground, qaColor } from '../../../palette'
import { PanelHeader, InfoField, StatusChip } from './shared'

interface Props {
  group: QAGroup
  onClose: () => void
}

export function QAGroupView({ group, onClose }: Props) {
  const domainLane = getDomainLane(normalizeQAGroupDomain(group))
  const builtCases = group.use_cases.filter((uc) => uc.built)
  const verifiedCases = builtCases.filter((uc) => uc.agent_status === 'pass' && uc.operator_status === 'pass')
  const failedCases = builtCases.filter((uc) => uc.agent_status === 'fail' || uc.operator_status === 'fail')
  const progressPct = builtCases.length > 0 ? Math.round((verifiedCases.length / builtCases.length) * 100) : 0

  return (
    <div className="detail-panel">
      <PanelHeader
        icon={<ShieldCheck size={17} strokeWidth={2} />}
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
            <span className="detail-panel-kind-tag">QA group</span>
          </>
        }
        title={group.name}
        progress={{
          label: `${verifiedCases.length}/${builtCases.length || group.use_cases.length} verified`,
          pct: progressPct,
          color: domainLane.color,
        }}
        onClose={onClose}
      />

      <div className="detail-panel-body">
        <section className="detail-panel-section">
          <h4 className="detail-panel-section-title">Readiness</h4>
          <div className="detail-panel-stat-grid">
            <InfoField label="Built use cases" value={`${builtCases.length}/${group.use_cases.length}`} />
            <InfoField
              label="Verified"
              value={`${verifiedCases.length}/${builtCases.length || group.use_cases.length}`}
              accent={verifiedCases.length > 0}
            />
            <InfoField
              label="Failures"
              value={String(failedCases.length)}
              warn={failedCases.length > 0}
              highlight={failedCases.length > 0}
            />
            <InfoField
              label="Pending"
              value={String(Math.max(builtCases.length - verifiedCases.length - failedCases.length, 0))}
              muted
            />
          </div>
        </section>

        <section className="detail-panel-section">
          <h4 className="detail-panel-section-title">
            Use cases
            <span className="detail-panel-section-count">{group.use_cases.length}</span>
          </h4>
          <div className="detail-panel-card-list">
            {group.use_cases.map((uc) => {
              const builtColor = uc.built ? qaColor('pass') : qaColor('untested')
              return (
                <article
                  key={uc.id}
                  className={`detail-panel-card${uc.built ? '' : ' detail-panel-card--dimmed'}`}
                >
                  <div className="detail-panel-card-top">
                    <div className="detail-panel-card-title">{uc.name}</div>
                    <span
                      className="detail-panel-status-pill"
                      style={{
                        color: builtColor,
                        backgroundColor: `${builtColor}14`,
                        borderColor: `${builtColor}28`,
                      }}
                    >
                      {uc.built ? 'Built' : 'Not built'}
                    </span>
                  </div>
                  <div className="detail-panel-card-meta">
                    <StatusChip label={`Agent ${uc.agent_status}`} status={uc.agent_status} />
                    <StatusChip label={`Operator ${uc.operator_status}`} status={uc.operator_status} />
                  </div>
                  <div className="detail-panel-use-case-task">{uc.task}</div>
                  {(uc.agent_notes || uc.operator_notes) && (
                    <div className="detail-panel-note-list">
                      {uc.agent_notes ? (
                        <div className="detail-panel-note detail-panel-note--compact">
                          <span className="detail-panel-note-label">Agent</span> {uc.agent_notes}
                        </div>
                      ) : null}
                      {uc.operator_notes ? (
                        <div className="detail-panel-note detail-panel-note--compact">
                          <span className="detail-panel-note-label">Operator</span> {uc.operator_notes}
                        </div>
                      ) : null}
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        </section>
      </div>
    </div>
  )
}
