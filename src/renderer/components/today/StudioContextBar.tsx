import { useEffect } from 'react'
import { useStore, isProjectTab } from '../../store'
import { useStudioProjectId } from '../../hooks/useStudioProjectId'

export function StudioContextBar() {
  const activeTab = useStore((s) => s.activeTab)
  const projectContext = useStore((s) => s.projectContext)
  const loadProjectContext = useStore((s) => s.loadProjectContext)
  const studioProjectId = useStudioProjectId()

  useEffect(() => {
    void loadProjectContext(studioProjectId)
  }, [studioProjectId, loadProjectContext])

  if (!isProjectTab(activeTab) || !projectContext) return null

  const { client_name, retainer_burn_percent, retainer_name } = projectContext
  if (!client_name && retainer_burn_percent == null) return null

  return (
    <div
      className="hidden md:flex items-center gap-3 px-3 text-caption text-muted"
      style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
      aria-label="Project context"
    >
      {client_name ? (
        <span>
          Client: <span className="text-primary-text">{client_name}</span>
        </span>
      ) : null}
      {retainer_burn_percent != null ? (
        <span className="inline-flex items-center gap-2">
          <span>
            {retainer_name ?? 'Retainer'}:{' '}
            <span className="text-primary-text">{retainer_burn_percent}%</span>
          </span>
          <span className="h-1.5 w-16 overflow-hidden rounded-full bg-border">
            <span
              className="block h-full rounded-full bg-accent"
              style={{ width: `${retainer_burn_percent}%` }}
            />
          </span>
        </span>
      ) : null}
    </div>
  )
}
