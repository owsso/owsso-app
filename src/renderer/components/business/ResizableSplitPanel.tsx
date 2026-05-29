import { useCallback, useEffect, useRef, useState } from 'react'

const STORAGE_KEY = 'owsso-finance-split-ratio'
const DEFAULT_RATIO = 0.38
const MIN_RATIO = 0.22
const MAX_RATIO = 0.65

function readStoredRatio(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_RATIO
    const n = Number(raw)
    if (!Number.isFinite(n)) return DEFAULT_RATIO
    return Math.min(MAX_RATIO, Math.max(MIN_RATIO, n))
  } catch {
    return DEFAULT_RATIO
  }
}

interface ResizableSplitPanelProps {
  left: React.ReactNode
  right: React.ReactNode
  ratio?: number
  onRatioChange?: (ratio: number) => void
}

export function ResizableSplitPanel({ left, right, ratio, onRatioChange }: ResizableSplitPanelProps) {
  const [internalRatio, setInternalRatio] = useState(() => ratio ?? readStoredRatio())
  const activeRatio = ratio ?? internalRatio
  const containerRef = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)

  useEffect(() => {
    if (ratio != null) setInternalRatio(ratio)
  }, [ratio])

  const commitRatio = useCallback(
    (next: number) => {
      const clamped = Math.min(MAX_RATIO, Math.max(MIN_RATIO, next))
      setInternalRatio(clamped)
      try {
        localStorage.setItem(STORAGE_KEY, String(clamped))
      } catch {
        /* ignore quota errors */
      }
      onRatioChange?.(clamped)
    },
    [onRatioChange]
  )

  useEffect(() => {
    function onMove(e: MouseEvent) {
      if (!dragging.current || !containerRef.current) return
      const rect = containerRef.current.getBoundingClientRect()
      const next = (e.clientX - rect.left) / rect.width
      commitRatio(next)
    }
    function onUp() {
      dragging.current = false
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [commitRatio])

  return (
    <div ref={containerRef} className="flex h-full min-h-0 w-full">
      <div className="min-h-0 overflow-hidden border-r border-border" style={{ width: `${activeRatio * 100}%` }}>
        {left}
      </div>
      <div
        role="separator"
        aria-orientation="vertical"
        aria-valuenow={Math.round(activeRatio * 100)}
        tabIndex={0}
        className="relative z-10 w-1 flex-shrink-0 cursor-col-resize bg-border/80 hover:bg-accent/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        onMouseDown={() => {
          dragging.current = true
          document.body.style.cursor = 'col-resize'
          document.body.style.userSelect = 'none'
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') commitRatio(activeRatio - 0.03)
          if (e.key === 'ArrowRight') commitRatio(activeRatio + 0.03)
        }}
      />
      <div className="min-h-0 flex-1 overflow-hidden">{right}</div>
    </div>
  )
}

export { STORAGE_KEY as FINANCE_SPLIT_STORAGE_KEY, DEFAULT_RATIO as FINANCE_SPLIT_DEFAULT_RATIO }
