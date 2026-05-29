import { useStore } from '../store'
import { ProjectsRootSetupPanel } from '../components/home/ProjectsRootSetupPanel'

export function BusinessPlaceholderView() {
  const studioStatus = useStore((s) => s.studioStatus)

  if (!studioStatus?.projectsRootValid) {
    return (
      <div className="h-full overflow-auto p-8" role="region" aria-labelledby="business-setup-heading">
        <h1 id="business-setup-heading" className="sr-only">
          Business setup
        </h1>
        <ProjectsRootSetupPanel />
      </div>
    )
  }

  return (
    <div className="flex h-full items-center justify-center bg-dark p-8">
      <div className="max-w-md text-center">
        <h1 className="text-heading font-semibold text-primary-text">Business</h1>
        <p className="mt-3 text-body-sm text-muted">
          Clients, retainers, and finance land in Phase B. Home is live with your studio project grid.
        </p>
      </div>
    </div>
  )
}
