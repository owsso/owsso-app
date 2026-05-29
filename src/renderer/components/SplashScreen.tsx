import { useEffect, useState } from 'react'

export function SplashScreen() {
  const [progress, setProgress] = useState(8)

  useEffect(() => {
    const id = window.setInterval(() => {
      setProgress((value) => (value >= 92 ? value : value + Math.random() * 12))
    }, 280)
    return () => window.clearInterval(id)
  }, [])

  return (
    <div className="min-h-screen bg-dark flex items-center justify-center px-6 relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 20%, var(--theme-accent) 0%, transparent 45%), radial-gradient(circle at 80% 70%, var(--palette-lavender) 0%, transparent 40%)',
        }}
      />
      <div className="relative text-center w-full max-w-sm">
        <p className="text-tag font-mono tracking-[0.28em] text-accent uppercase mb-4">
          Owsso OS
        </p>
        <h1 className="text-heading-sm font-semibold text-primary-text mb-6">
          Project Orchestration
        </h1>
        <div className="h-1.5 rounded-full bg-white/10 overflow-hidden mb-3">
          <div
            className="h-full rounded-full bg-gradient-to-r from-accent via-accent-light to-accent transition-all duration-300 ease-out"
            style={{ width: `${Math.min(progress, 100)}%` }}
          />
        </div>
        <p className="text-body-sm text-muted font-mono">Loading workspace…</p>
      </div>
    </div>
  )
}
