import type { TimelineEventType } from '../../studio/types'

const OPTIONS: { id: TimelineEventType; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'project', label: 'Projects' },
  { id: 'retainer', label: 'Retainers' },
  { id: 'lifecycle', label: 'Lifecycle' },
  { id: 'invoice', label: 'Invoices' },
  { id: 'note', label: 'Notes' },
]

interface TimelineTypeFilterProps {
  value: TimelineEventType
  onChange: (value: TimelineEventType) => void
}

export function TimelineTypeFilter({ value, onChange }: TimelineTypeFilterProps) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Timeline type filter">
      {OPTIONS.map((opt) => (
        <button
          key={opt.id}
          type="button"
          onClick={() => onChange(opt.id)}
          className={`rounded-md px-2.5 py-1 text-caption font-medium ${
            value === opt.id ? 'bg-accent/15 text-accent' : 'bg-surface/60 text-muted hover:text-primary-text'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}
