import { ClipboardList, Flag } from 'lucide-react'
import type { ChecklistCategory } from '../../../../main/parser'
import { selectCategoryProgress } from '../../../store'
import { getProgressCriticalColor, getProgressDefaultColor, tagBackground } from '../../../palette'
import { PanelHeader, ChecklistItemRow } from './shared'

interface Props {
  category: ChecklistCategory
  onClose: () => void
}

export function CategoryView({ category, onClose }: Props) {
  const { done, total, pct } = selectCategoryProgress(category)
  const isCritical = category.risk_level === 'critical'
  const color = isCritical ? getProgressCriticalColor() : getProgressDefaultColor()
  const remaining = total - done

  return (
    <div className="detail-panel">
      <PanelHeader
        icon={<ClipboardList size={17} strokeWidth={2} />}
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
              Checklist
            </span>
            <span className="detail-panel-kind-tag">Target W{category.target_week}</span>
            {isCritical ? (
              <span
                className="detail-panel-status-pill"
                style={{
                  color: getProgressCriticalColor(),
                  backgroundColor: `${getProgressCriticalColor()}14`,
                  borderColor: `${getProgressCriticalColor()}28`,
                }}
              >
                <span
                  className="detail-panel-status-dot"
                  style={{ backgroundColor: getProgressCriticalColor() }}
                />
                Critical
              </span>
            ) : null}
          </>
        }
        title={category.title}
        subtitle={
          remaining > 0
            ? `${remaining} item${remaining === 1 ? '' : 's'} remaining before submission readiness.`
            : 'All submission items complete for this category.'
        }
        progress={{ label: `${done}/${total} items`, pct, color }}
        onClose={onClose}
      />

      <div className="detail-panel-body">
        {isCritical && remaining > 0 ? (
          <section className="detail-panel-section">
            <div className="detail-panel-callout detail-panel-callout--warn">
              <Flag size={14} strokeWidth={2} className="detail-panel-callout-icon" />
              <div>
                <div className="detail-panel-callout-title">Critical path item</div>
                <div className="detail-panel-callout-text">
                  This category blocks submission until all items are verified.
                </div>
              </div>
            </div>
          </section>
        ) : null}

        <section className="detail-panel-section">
          <h4 className="detail-panel-section-title">
            Checklist items
            <span className="detail-panel-section-count">
              {done}/{total}
            </span>
          </h4>
          {category.items.length > 0 ? (
            <div className="detail-panel-checklist">
              {category.items.map((item) => (
                <ChecklistItemRow
                  key={item.id}
                  label={item.label}
                  done={item.done}
                  completedAt={item.completed_at}
                />
              ))}
            </div>
          ) : (
            <div className="detail-panel-empty">No checklist items defined.</div>
          )}
        </section>
      </div>
    </div>
  )
}
