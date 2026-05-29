import { selectMilestoneProgress } from '../../store'
import { domainColor, tagBackground } from '../../palette'
import type { Milestone } from '../../../main/parser'

interface ContextBarProps {
  milestones: Milestone[]
  activeMilestoneIndex: number
  onMilestoneChange: (index: number) => void
}

function ProgressRing({ milestone, size = 36 }: { milestone: Milestone; size?: number }) {
  const { done, total, pct } = selectMilestoneProgress(milestone)
  const color = domainColor(milestone.domain)
  const stroke = 3
  const r = (size - stroke) / 2 - 1
  const circumference = 2 * Math.PI * r

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="flex-shrink-0">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="var(--theme-panel)"
        className="progress-ring-disc"
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="var(--theme-progress-track)"
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={`${(pct / 100) * circumference} ${circumference}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text
        x={size / 2}
        y={size / 2}
        textAnchor="middle"
        dominantBaseline="central"
        className="task-context-ring-text"
        fontSize={size <= 28 ? 7 : 8}
      >
        {done}/{total}
      </text>
    </svg>
  )
}

export function ContextBar({ milestones, activeMilestoneIndex, onMilestoneChange }: ContextBarProps) {
  const active = milestones[activeMilestoneIndex]
  const next = milestones[activeMilestoneIndex + 1] ?? null
  if (!active) return null

  const color = domainColor(active.domain)
  const { done, total } = selectMilestoneProgress(active)

  return (
    <div className="task-board-toolbar">
      <div className="task-board-toolbar-primary">
        <ProgressRing milestone={active} size={36} />

        <div className="task-board-toolbar-copy min-w-0">
          <div className="task-board-toolbar-heading">
            <span
              className="task-board-toolbar-domain"
              style={{ color, backgroundColor: tagBackground(color) }}
            >
              {active.domain.replace(/_/g, ' ')}
            </span>
            <span className="task-board-toolbar-title">{active.title}</span>
            {active.is_key_milestone && (
              <span className="task-board-toolbar-key">
                ★ {active.key_milestone_label}
              </span>
            )}
          </div>
          <span className="task-board-toolbar-meta">
            Week {active.week} · {done}/{total} tasks
          </span>
        </div>
      </div>

      <div className="task-board-toolbar-actions">
        <div className="task-board-nav">
          <button
            type="button"
            className="task-board-nav-btn"
            disabled={activeMilestoneIndex <= 0}
            onClick={() => onMilestoneChange(activeMilestoneIndex - 1)}
            title="Previous milestone"
            aria-label="Previous milestone"
          >
            ‹
          </button>
          <select
            className="task-board-nav-select"
            value={activeMilestoneIndex}
            onChange={(e) => onMilestoneChange(Number(e.target.value))}
            aria-label="Select milestone"
          >
            {milestones.map((m, i) => (
              <option key={m.id} value={i}>
                W{m.week} — {m.title}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="task-board-nav-btn"
            disabled={activeMilestoneIndex >= milestones.length - 1}
            onClick={() => onMilestoneChange(activeMilestoneIndex + 1)}
            title="Next milestone"
            aria-label="Next milestone"
          >
            ›
          </button>
        </div>

        {next ? (
          <>
            <div className="task-board-inset-divider task-board-inset-divider--next" aria-hidden="true" />
            <div className="task-board-next-up">
              <span className="task-board-next-up-label">Next up</span>
              <ProgressRing milestone={next} size={28} />
              <span className="task-board-next-up-title">{next.title}</span>
            </div>
          </>
        ) : (
          <span className="task-board-next-up-label task-board-next-up-label--solo">Final milestone</span>
        )}
      </div>
    </div>
  )
}
