import { useEffect } from 'react'

interface MilestoneCelebrationProps {
  title: string
  onComplete: () => void
}

export function MilestoneCelebration({ title, onComplete }: MilestoneCelebrationProps) {
  useEffect(() => {
    const id = window.setTimeout(onComplete, 2600)
    return () => window.clearTimeout(id)
  }, [onComplete])

  return (
    <div
      className="milestone-celebration fixed inset-0 z-[200] pointer-events-none flex items-center justify-center"
      role="status"
      aria-live="polite"
    >
      <div className="milestone-celebration-card rounded-2xl border border-on-track/30 bg-panel/95 px-8 py-6 text-center shadow-2xl">
        <div className="milestone-celebration-ring mx-auto mb-4 w-14 h-14 rounded-full border-2 border-on-track flex items-center justify-center text-on-track text-2xl font-bold">
          ✓
        </div>
        <p className="text-tag font-mono tracking-widest text-on-track uppercase mb-2">Milestone complete</p>
        <p className="text-heading-sm font-semibold text-primary-text max-w-sm">{title}</p>
      </div>
    </div>
  )
}
