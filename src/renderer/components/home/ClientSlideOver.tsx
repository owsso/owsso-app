import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import type { StudioClient, StudioProject } from '../../studio/types'
import { lifecycleLabel } from '../../studio/labels'
import { useFocusTrap } from '../../hooks/useFocusTrap'

interface ClientSlideOverProps {
  client: StudioClient | null
  projects: StudioProject[]
  open: boolean
  onClose: () => void
}

export function ClientSlideOver({ client, projects, open, onClose }: ClientSlideOverProps) {
  const panelRef = useRef<HTMLElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  useFocusTrap(open && !!client, panelRef)

  useEffect(() => {
    if (!open) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  useEffect(() => {
    if (open && client) closeRef.current?.focus()
  }, [open, client])

  if (!open || !client) return null

  return (
    <div className="fixed inset-0 z-[90] flex justify-end" role="presentation">
      <button
        type="button"
        className="absolute inset-0 bg-black/40 studio-motion-safe"
        aria-label="Close client panel"
        onClick={onClose}
        tabIndex={-1}
      />
      <aside
        ref={panelRef}
        className="relative flex h-full w-full max-w-[560px] min-w-[480px] flex-col border-l border-border bg-panel shadow-2xl studio-motion-safe"
        role="dialog"
        aria-modal="true"
        aria-labelledby="client-slideover-title"
        data-testid="client-slide-over"
        style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
      >
        <header className="flex items-start justify-between gap-4 border-b border-border px-6 py-5">
          <div>
            <p className="text-caption font-mono uppercase tracking-widest text-muted">Client</p>
            <h2 id="client-slideover-title" className="text-heading-sm font-semibold text-primary-text">
              {client.name}
            </h2>
            {client.name_ar && (
              <p className="mt-1 text-body-sm text-muted" dir="rtl" lang="ar">
                {client.name_ar}
              </p>
            )}
            <p className="mt-2 text-label text-muted">
              {lifecycleLabel(client.lifecycle_stage)} · {client.currency}
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-muted hover:bg-surface hover:text-primary-text"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </header>

        <div className="flex-1 overflow-auto px-6 py-5">
          <h3 className="mb-3 text-label font-semibold uppercase tracking-wide text-muted">Projects</h3>
          {projects.length === 0 ? (
            <p className="text-body-sm text-muted">No projects linked to this client.</p>
          ) : (
            <ul className="space-y-2" aria-label="Client projects">
              {projects.map((p) => (
                <li
                  key={p.id}
                  className="rounded-lg border border-border bg-surface/50 px-3 py-2 text-body-sm"
                >
                  <span className="font-medium text-primary-text">{p.name}</span>
                  <span className="ml-2 text-caption text-muted">{p.status}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </div>
  )
}
