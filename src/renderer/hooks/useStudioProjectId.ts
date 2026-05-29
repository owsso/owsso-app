import { useMemo } from 'react'
import { useStore, isProjectTab } from '../store'

function joinPaths(base: string, rel: string): string {
  const b = base.replace(/\\/g, '/').replace(/\/$/, '')
  const r = rel.replace(/\\/g, '/').replace(/^\//, '')
  return `${b}/${r}`
}

/** Map OWSSO workspace project root → Studio SQLite project id. */
export function useStudioProjectId(): string | null {
  const activeTab = useStore((s) => s.activeTab)
  const workspaceStatus = useStore((s) => s.workspaceStatus)
  const studioProjects = useStore((s) => s.studioProjects)
  const studioStatus = useStore((s) => s.studioStatus)

  return useMemo(() => {
    if (!isProjectTab(activeTab)) return null
    const root = studioStatus?.projectsRoot
    const projectRoot = workspaceStatus?.projectRoot
    if (!root || !projectRoot) return null

    const normalizedRoot = root.replace(/\\/g, '/').replace(/\/$/, '')
    const normalizedProject = projectRoot.replace(/\\/g, '/').replace(/\/$/, '')

    const match = studioProjects.find((p) => {
      if (p.drive_folder) {
        const abs = joinPaths(normalizedRoot, p.drive_folder).replace(/\/$/, '')
        if (abs === normalizedProject) return true
      }
      if (p.tracker_path && normalizedProject.endsWith(p.tracker_path.replace(/\\/g, '/'))) return true
      return false
    })
    return match?.id ?? null
  }, [activeTab, studioProjects, studioStatus?.projectsRoot, workspaceStatus?.projectRoot])
}
