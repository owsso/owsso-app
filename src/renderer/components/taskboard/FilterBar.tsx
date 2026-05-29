export type FilterType = 'all' | 'my_tasks' | 'agent_tasks' | 'blocked'

interface FilterBarProps {
  active: FilterType
  onChange: (filter: FilterType) => void
  counts: Record<FilterType, number>
}

const FILTERS: { id: FilterType; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'my_tasks', label: 'owsso' },
  { id: 'agent_tasks', label: 'Agents' },
  { id: 'blocked', label: 'Blocked' },
]

export function FilterBar({ active, onChange, counts }: FilterBarProps) {
  return (
    <div className="task-board-filters">
      <div className="task-board-segmented" role="tablist" aria-label="Task filters">
        {FILTERS.map((f) => {
          const isActive = active === f.id
          return (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange(f.id)}
              className={`task-board-segment ${isActive ? 'task-board-segment--active' : ''}`}
            >
              {f.label}
              <span className="task-board-segment-count">{counts[f.id]}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
