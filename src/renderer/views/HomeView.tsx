import { useEffect, useMemo } from 'react'
import { useStore } from '../store'
import type { DemoFilter } from '../studio/types'
import type { StudioProject } from '../studio/types'
import { DemoFilterBar } from '../components/home/DemoFilterBar'
import { VirtualizedProjectGrid } from '../components/home/VirtualizedProjectGrid'
import { ClientSlideOver } from '../components/home/ClientSlideOver'
import { ProjectsRootSetupPanel } from '../components/home/ProjectsRootSetupPanel'
import { TodayCockpitConnected } from '../components/today/TodayCockpit'

function filterProjects(projects: StudioProject[], filter: DemoFilter): StudioProject[] {
  if (filter === 'live') return projects.filter((p) => !p.is_demo)
  if (filter === 'demo') return projects.filter((p) => p.is_demo)
  return projects
}

export function HomeView() {
  const {
    studioStatus,
    studioClients,
    studioProjects,
    studioLoading,
    demoFilter,
    showDemoData,
    setDemoFilter,
    openClientSlideOver,
    clientSlideOverOpen,
    selectedClientId,
    closeClientSlideOver,
    showToast,
    setActiveTab,
    loadTodayPayload,
  } = useStore()

  useEffect(() => {
    void loadTodayPayload()
  }, [loadTodayPayload, showDemoData])

  const effectiveFilter: DemoFilter = showDemoData ? demoFilter : 'live'

  const clientNames = useMemo(
    () => Object.fromEntries(studioClients.map((c) => [c.id, c.name])),
    [studioClients]
  )

  const filtered = useMemo(
    () => filterProjects(studioProjects, effectiveFilter),
    [studioProjects, effectiveFilter]
  )

  const clientProjects = useMemo(
    () => studioProjects.filter((p) => p.client_id === selectedClientId),
    [studioProjects, selectedClientId]
  )

  const selectedClient = studioClients.find((c) => c.id === selectedClientId) ?? null

  const clientGrid = filtered.filter((p) => !p.is_personal)
  const personalGrid = filtered.filter((p) => p.is_personal)

  const sandboxProject = studioProjects.find((p) => p.is_sandbox)

  async function handleOpenProject(project: StudioProject) {
    if (!studioStatus?.projectsRootValid) {
      showToast('Set OWSSO_PROJECTS_ROOT before opening projects.', 'error')
      return
    }
    if (project.folder_missing && !project.is_sandbox) {
      showToast('Project folder not found on Drive.', 'info')
    }
    if (project.is_sandbox) {
      showToast('Sandbox uses fixture data — open Task Board after linking _sandbox.', 'info')
    }
    setActiveTab('task-board')
  }

  if (!studioStatus?.projectsRootValid) {
    return (
      <div className="h-full overflow-auto p-8" role="region" aria-labelledby="home-setup-heading" data-testid="home-setup">
        <h1 id="home-setup-heading" className="sr-only">
          Home setup
        </h1>
        <ProjectsRootSetupPanel />
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col bg-dark" data-testid="home-view">
      <header className="flex-shrink-0 border-b border-border px-8 py-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-caption font-mono uppercase tracking-[0.2em] text-accent">Studio</p>
            <h1 className="text-heading font-semibold text-primary-text">Home</h1>
            <p className="mt-1 text-body-sm text-muted">
              {clientGrid.length} client projects · {personalGrid.length} personal
            </p>
          </div>
          <DemoFilterBar
            value={effectiveFilter}
            onChange={setDemoFilter}
            disabled={!showDemoData}
          />
        </div>
      </header>

      {sandboxProject && effectiveFilter !== 'live' && (
        <div className="mx-8 mt-4 rounded-lg border border-[var(--studio-color-demo)]/40 bg-[var(--studio-color-demo-muted)] px-4 py-3 text-body-sm text-primary-text">
          <span className="font-semibold text-[var(--studio-color-demo)]">Sandbox</span>
          {' — '}
          {sandboxProject.name} uses hand-authored fixture data. MCP writes stay in the demo partition.
        </div>
      )}

      <div className="flex-1 min-h-0 overflow-auto px-8 py-6">
        <TodayCockpitConnected />

        {studioLoading ? (
          <p className="text-body-sm text-muted">Loading studio data…</p>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-10 text-center">
            <p className="text-body text-primary-text">No projects yet</p>
            <p className="mt-2 text-body-sm text-muted">
              {effectiveFilter === 'live'
                ? 'Live mode hides demo records. Switch to All or Demo, or add your first client.'
                : 'Add your first client or import from a CRM lead.'}
            </p>
          </div>
        ) : (
          <div className="flex h-full flex-col gap-8">
            <section aria-labelledby="home-client-projects">
              <h2 id="home-client-projects" className="mb-4 text-label font-semibold uppercase tracking-wide text-muted">
                Client projects
              </h2>
              <div className="h-[min(50vh,28rem)] min-h-[12rem]">
                {clientGrid.length > 0 ? (
                  <VirtualizedProjectGrid
                    projects={clientGrid}
                    clientNames={clientNames}
                    onOpenProject={handleOpenProject}
                    onClientClick={openClientSlideOver}
                  />
                ) : (
                  <p className="text-body-sm text-muted">No client projects in this filter.</p>
                )}
              </div>
            </section>

            {personalGrid.length > 0 && (
              <section aria-labelledby="home-personal-projects">
                <h2 id="home-personal-projects" className="mb-4 text-label font-semibold uppercase tracking-wide text-muted">
                  Personal projects
                </h2>
                <div className="h-[min(40vh,20rem)] min-h-[10rem]">
                  <VirtualizedProjectGrid
                    projects={personalGrid}
                    clientNames={clientNames}
                    onOpenProject={handleOpenProject}
                    onClientClick={openClientSlideOver}
                  />
                </div>
              </section>
            )}
          </div>
        )}
      </div>

      <ClientSlideOver
        client={selectedClient}
        projects={clientProjects}
        open={clientSlideOverOpen}
        onClose={closeClientSlideOver}
      />
    </div>
  )
}
