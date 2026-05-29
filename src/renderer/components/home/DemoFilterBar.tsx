import { useRef } from 'react'
import type { DemoFilter } from '../../studio/types'

interface DemoFilterBarProps {
  value: DemoFilter
  onChange: (value: DemoFilter) => void
  disabled?: boolean
}

const OPTIONS: { id: DemoFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'live', label: 'Live' },
  { id: 'demo', label: 'Demo' },
]

export function DemoFilterBar({ value, onChange, disabled }: DemoFilterBarProps) {
  const groupRef = useRef<HTMLDivElement>(null)

  function focusOption(index: number) {
    const buttons = groupRef.current?.querySelectorAll<HTMLButtonElement>('button[role="radio"]')
    buttons?.[index]?.focus()
  }

  function onKeyDown(e: React.KeyboardEvent, index: number) {
    if (disabled) return
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault()
      const next = (index + 1) % OPTIONS.length
      onChange(OPTIONS[next].id)
      focusOption(next)
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault()
      const prev = (index - 1 + OPTIONS.length) % OPTIONS.length
      onChange(OPTIONS[prev].id)
      focusOption(prev)
    }
  }

  return (
    <div
      ref={groupRef}
      className={`inline-flex rounded-lg border border-border bg-surface/40 p-0.5 ${disabled ? 'opacity-50' : ''}`}
      role="radiogroup"
      aria-label="Demo data filter"
      aria-disabled={disabled || undefined}
    >
      {OPTIONS.map((opt, index) => (
        <button
          key={opt.id}
          type="button"
          role="radio"
          disabled={disabled}
          aria-checked={value === opt.id}
          onClick={() => onChange(opt.id)}
          onKeyDown={(e) => onKeyDown(e, index)}
          className={`rounded-md px-3 py-1.5 text-label font-medium transition-colors studio-motion-safe ${
            value === opt.id
              ? 'bg-accent/15 text-accent'
              : 'text-muted hover:text-primary-text'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}
