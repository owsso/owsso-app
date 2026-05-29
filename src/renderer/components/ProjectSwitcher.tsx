import {
  useStore,
  selectProjects,
  selectOverallProgress,
  type ProjectId,
} from '../store'

export function ProjectSwitcher() {
  const tracker = useStore((s) => s.tracker)
  const activeProjectId = useStore((s) => s.activeProjectId)
  const setActiveProject = useStore((s) => s.setActiveProject)

  if (!tracker) return null

  const projects = selectProjects(tracker)
  if (projects.length <= 1) {
    const project = projects[0]
    const pct = Math.round(selectOverallProgress(tracker, project?.id as ProjectId) * 100)
    return (
      <div
        className="flex items-center gap-2 text-sm font-medium text-primary-text"
        style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
      >
        <span>{project?.title ?? 'Project'}</span>
        <span className="text-xs text-muted font-mono">{pct}%</span>
      </div>
    )
  }

  return (
    <div
      className="flex items-center gap-2"
      style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
    >
      <label htmlFor="project-switcher" className="sr-only">
        Switch project
      </label>
      <select
        id="project-switcher"
        value={activeProjectId}
        onChange={(e) => setActiveProject(e.target.value as ProjectId)}
        className="bg-surface/80 border border-border/80 rounded-lg px-3 py-1.5 text-sm text-primary-text font-medium transition-colors hover:border-border focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent/40"
      >
        {projects.map((project) => {
          const pct = Math.round(selectOverallProgress(tracker, project.id as ProjectId) * 100)
          return (
            <option key={project.id} value={project.id}>
              {project.title} ({pct}%)
            </option>
          )
        })}
      </select>
    </div>
  )
}
