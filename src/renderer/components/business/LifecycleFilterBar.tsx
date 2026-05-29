import { LIFECYCLE_STAGES } from '../../studio/types'
import { lifecycleLabel } from '../../studio/labels'

interface LifecycleFilterBarProps {
  value: string | null
  onChange: (value: string | null) => void
}

export function LifecycleFilterBar({ value, onChange }: LifecycleFilterBarProps) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Lifecycle stage filter">
      <button
        type="button"
        onClick={() => onChange(null)}
        className={`rounded-full px-3 py-1 text-label font-medium ${
          value === null ? 'bg-accent/15 text-accent' : 'bg-surface text-muted hover:text-primary-text'
        }`}
      >
        All stages
      </button>
      {LIFECYCLE_STAGES.map((stage) => (
        <button
          key={stage}
          type="button"
          onClick={() => onChange(stage)}
          className={`rounded-full px-3 py-1 text-label font-medium ${
            value === stage ? 'bg-accent/15 text-accent' : 'bg-surface text-muted hover:text-primary-text'
          }`}
        >
          {lifecycleLabel(stage)}
        </button>
      ))}
    </div>
  )
}
