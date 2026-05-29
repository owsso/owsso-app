import { useEffect, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { useStore } from '../store'
import { parseProjectDisplayName } from '../../common/projectDisplay'
import { getProjectKindTags, PROJECT_KIND_META } from '../projectKind'
import { ProjectOverlay } from './ProjectOverlay'

type ProjectEntry = {
  id: string
  name: string
  path: string
  category: string
  hasRoadmap: boolean
  hasTracker: boolean
  kindTags: Array<'creative' | 'code' | 'mixed' | 'general'>
}

export function OwssoDriveProjectPicker() {
  const workspaceStatus = useStore((s) => s.workspaceStatus)
  const tracker = useStore((s) => s.tracker)
  const overlayOpen = useStore((s) => s.projectOverlayOpen)
  const setOverlayOpen = useStore((s) => s.setProjectOverlayOpen)
  const [projects, setProjects] = useState<ProjectEntry[]>([])

  useEffect(() => {
    window.api.owsso.listProjects().then(setProjects).catch(console.error)
  }, [workspaceStatus?.projectRoot])

  const currentPath = workspaceStatus?.projectRoot ?? ''
  const kindTags = getProjectKindTags(tracker)
  const currentProject = projects.find((p) => p.path === currentPath)

  return (
    <>
      <button
        type="button"
        onClick={() => setOverlayOpen(true)}
        className="titlebar-brand-btn"
        style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        title="Switch project"
      >
        <div className="titlebar-brand-row">
          <span className="titlebar-wordmark">Owsso OS</span>
          {tracker ? (
            <div className="titlebar-kind-tags">
              {kindTags.map((kind) => {
                const meta = PROJECT_KIND_META[kind]
                return (
                  <span
                    key={kind}
                    className="titlebar-kind-tag"
                    style={{
                      color: meta.color,
                      backgroundColor: `${meta.color}14`,
                      borderColor: `${meta.color}28`,
                    }}
                    title={meta.description}
                  >
                    {meta.label}
                  </span>
                )
              })}
            </div>
          ) : null}
        </div>

        {currentProject ? (
          <div className="titlebar-project-row">
            <span className="titlebar-project-name">
              {parseProjectDisplayName(currentProject.name).primary}
            </span>
            {projects.length > 1 ? (
              <ChevronDown size={12} strokeWidth={2} className="titlebar-project-chevron" aria-hidden="true" />
            ) : null}
          </div>
        ) : null}
      </button>

      {overlayOpen && projects.length > 0 ? (
        <ProjectOverlay
          projects={projects}
          currentPath={currentPath}
          onClose={() => setOverlayOpen(false)}
        />
      ) : null}
    </>
  )
}
