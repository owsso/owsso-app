import type { StudioProject } from '../../studio/types'
import { projectStatusClass, projectStatusLabel } from '../../studio/labels'

interface ProjectCardProps {
  project: StudioProject
  clientName?: string | null
  onOpen: (project: StudioProject) => void
  onClientClick?: (clientId: string) => void
}

export function ProjectCard({ project, clientName, onOpen, onClientClick }: ProjectCardProps) {
  const isSandbox = project.is_sandbox || project.slug === 'sandbox'

  return (
    <article
      role="listitem"
      className={`studio-project-card group relative flex flex-col rounded-xl border border-border bg-panel/80 p-4 transition-colors hover:border-accent/40 focus-within:border-accent/40 studio-motion-safe ${
        isSandbox ? 'ring-1 ring-[var(--studio-color-demo)]/30' : ''
      }`}
    >
      {isSandbox && (
        <div
          className="absolute inset-x-0 top-0 h-1 rounded-t-xl bg-[var(--studio-color-demo)]"
          aria-hidden
        />
      )}

      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-body-lg font-semibold text-primary-text">{project.name}</h3>
          {clientName && project.client_id && (
            <button
              type="button"
              className="mt-0.5 truncate text-label text-muted hover:text-accent text-left"
              onClick={(e) => {
                e.stopPropagation()
                onClientClick?.(project.client_id!)
              }}
            >
              {clientName}
            </button>
          )}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          {project.is_demo && (
            <span className="rounded-full bg-[var(--studio-color-demo-muted)] px-2 py-0.5 text-caption font-medium text-[var(--studio-color-demo)]">
              Demo
            </span>
          )}
          <span className={`rounded-full px-2 py-0.5 text-caption font-medium ${projectStatusClass(project.status)}`}>
            {projectStatusLabel(project.status)}
          </span>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap gap-1.5 text-caption text-muted">
        {project.service_type && (
          <span className="rounded-md bg-surface px-2 py-0.5">{project.service_type}</span>
        )}
        {project.folder_missing && (
          <span className="rounded-md bg-behind/10 px-2 py-0.5 text-behind">Folder missing</span>
        )}
      </div>

      <button
        type="button"
        onClick={() => onOpen(project)}
        className="mt-auto w-full rounded-lg border border-border bg-surface/60 px-3 py-2 text-body-sm font-medium text-primary-text transition-colors hover:border-accent/50 hover:bg-accent/10"
      >
        Open project
      </button>
    </article>
  )
}
