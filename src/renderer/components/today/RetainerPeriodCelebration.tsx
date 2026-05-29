import { useEffect } from 'react'

interface RetainerPeriodCelebrationProps {
  title: string
  onComplete: () => void
}

export function RetainerPeriodCelebration({ title, onComplete }: RetainerPeriodCelebrationProps) {
  useEffect(() => {
    const id = window.setTimeout(onComplete, 2200)
    return () => window.clearTimeout(id)
  }, [onComplete])

  return (
    <div
      className="retainer-period-celebration fixed inset-0 z-[195] pointer-events-none flex items-start justify-center pt-[18vh]"
      role="status"
      aria-live="polite"
    >
      <div className="retainer-period-celebration-card rounded-xl border border-border/80 bg-panel/92 px-6 py-4 text-center shadow-lg backdrop-blur-sm">
        <p className="text-caption font-mono uppercase tracking-[0.18em] text-muted">Retainer period closed</p>
        <p className="mt-1 text-body-sm font-medium text-primary-text max-w-xs">{title}</p>
      </div>
    </div>
  )
}
