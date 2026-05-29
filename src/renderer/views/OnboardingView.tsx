import { useMemo } from 'react'
import { FolderOpen, FileText, Rocket } from 'lucide-react'
import { loadTrackerFromWorkspace, useStore } from '../store'

async function activateWorkspace() {
  const result = await window.api.workspace.generateTracker()
  useStore.getState().setWorkspaceStatus(result.status)
  await loadTrackerFromWorkspace()
}

type WizardStep = 1 | 2 | 3

export function OnboardingView() {
  const { workspaceStatus, loading, error, setLoading, setError, setTracker, setWorkspaceStatus } = useStore()

  async function withAction(action: () => Promise<void>) {
    setLoading(true)
    setError(null)
    try {
      await action()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

  const projectRoot = workspaceStatus?.projectRoot
  const roadmapExists = Boolean(workspaceStatus?.roadmapExists)
  const trackerExists = Boolean(workspaceStatus?.trackerExists)

  const step = useMemo<WizardStep>(() => {
    if (trackerExists) return 3
    if (projectRoot && roadmapExists) return 3
    if (projectRoot) return 2
    return 1
  }, [projectRoot, roadmapExists, trackerExists])

  const steps = [
    { id: 1 as const, label: 'Choose folder', icon: FolderOpen },
    { id: 2 as const, label: 'Add roadmap', icon: FileText },
    { id: 3 as const, label: 'Activate', icon: Rocket },
  ]

  return (
    <div className="min-h-screen bg-dark text-primary-text flex items-center justify-center px-6 py-10">
      <div className="w-full max-w-3xl rounded-2xl border border-border bg-panel/80 p-8">
        <div className="mb-8 text-center">
          <p className="text-tag font-mono tracking-[0.2em] text-accent uppercase mb-3">
            Owsso OS
          </p>
          <h1 className="text-heading-sm font-semibold mb-3">Open a project from Drive</h1>
          <p className="text-body-sm text-muted leading-6 max-w-2xl mx-auto">
            Manage creative and code projects from{' '}
            <code className="text-accent font-mono">03-Projects/</code>. Pick a folder, add a roadmap,
            then launch Owsso OS.
          </p>
        </div>

        <ol className="flex items-center justify-center gap-2 sm:gap-4 mb-8" aria-label="Setup progress">
          {steps.map((item, index) => {
            const Icon = item.icon
            const isComplete = step > item.id
            const isCurrent = step === item.id
            return (
              <li key={item.id} className="flex items-center gap-2 sm:gap-4">
                <div
                  className={`flex items-center gap-2 rounded-full px-3 py-1.5 border ${
                    isComplete
                      ? 'border-on-track/40 bg-on-track/10 text-on-track'
                      : isCurrent
                        ? 'border-accent/50 bg-accent/10 text-accent'
                        : 'border-border bg-dark/40 text-muted'
                  }`}
                >
                  <Icon size={14} aria-hidden />
                  <span className="text-tag font-semibold whitespace-nowrap">{item.label}</span>
                </div>
                {index < steps.length - 1 && (
                  <span className="hidden sm:block w-8 h-px bg-border" aria-hidden />
                )}
              </li>
            )
          })}
        </ol>

        {step === 1 && (
          <section className="rounded-xl border border-border bg-dark/60 p-6">
            <h2 className="text-body font-semibold mb-2">1. Choose project folder</h2>
            <p className="text-body-sm text-muted mb-5">
              Point Owsso OS at a folder under{' '}
              <code className="text-accent font-mono">03-Projects/</code>.
            </p>
            <button
              type="button"
              className="rounded-md bg-accent px-4 py-2 text-body-sm font-semibold text-primary-text disabled:opacity-50"
              disabled={loading}
              onClick={() => withAction(async () => {
                const result = await window.api.workspace.chooseProjectFolder()
                setWorkspaceStatus(result.status)
                setTracker(null)
                if (result.canceled) return
                if (result.status.trackerExists) {
                  await loadTrackerFromWorkspace()
                } else if (result.status.roadmapExists) {
                  await activateWorkspace()
                }
              })}
            >
              Choose folder
            </button>
          </section>
        )}

        {step === 2 && (
          <section className="rounded-xl border border-border bg-dark/60 p-6">
            <h2 className="text-body font-semibold mb-2">2. Add roadmap.md</h2>
            <p className="text-body-sm text-muted mb-2">
              Import an existing roadmap or scaffold a starter file.
            </p>
            {projectRoot && (
              <p className="text-caption font-mono text-muted break-all mb-5">{projectRoot}</p>
            )}
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                className="rounded-md border border-border px-4 py-2 text-body-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
                disabled={!projectRoot || loading}
                onClick={() => withAction(async () => {
                  const result = await window.api.workspace.importRoadmap()
                  setWorkspaceStatus(result.status)
                  if (!result.canceled) await activateWorkspace()
                })}
              >
                Import roadmap.md
              </button>
              <button
                type="button"
                className="rounded-md border border-border px-4 py-2 text-body-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
                disabled={!projectRoot || loading}
                onClick={() => withAction(async () => {
                  const result = await window.api.workspace.createStarterRoadmap()
                  setWorkspaceStatus(result.status)
                  await activateWorkspace()
                })}
              >
                Create roadmap.md
              </button>
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="rounded-xl border border-border bg-dark/60 p-6">
            <h2 className="text-body font-semibold mb-2">3. Activate Owsso OS</h2>
            <p className="text-body-sm text-muted mb-2">
              {roadmapExists
                ? 'Roadmap detected — generate the tracker and open the dashboard.'
                : 'Your tracker is ready to open.'}
            </p>
            {projectRoot && (
              <p className="text-caption font-mono text-muted break-all mb-5">{projectRoot}</p>
            )}
            {roadmapExists && (
              <p className="text-caption text-on-track mb-4" role="status">
                Roadmap detected. Activation will populate the dashboard.
              </p>
            )}
            <button
              type="button"
              className="rounded-md border border-accent/40 px-4 py-2 text-body-sm font-semibold text-accent disabled:opacity-40 disabled:cursor-not-allowed"
              disabled={!projectRoot || !roadmapExists || trackerExists || loading}
              onClick={() => withAction(async () => {
                await activateWorkspace()
              })}
            >
              Activate Owsso OS
            </button>
          </section>
        )}

        <div className="mt-6 rounded-xl border border-border bg-dark/60 p-5">
          <h2 className="text-body-sm font-semibold mb-3">How it works</h2>
          <pre className="overflow-x-auto text-caption leading-6 text-primary-text/75 font-mono">
{`project folder
    │
    ├─ docs/roadmap.md exists ───────► generate tracker ───────► open dashboard
    │
    └─ docs/roadmap.md missing
           ├─ import roadmap.md ─────► generate tracker ───────► open dashboard
           └─ create roadmap.md
                + manifesto.md ──────► generate tracker ───────► open dashboard`}
          </pre>
        </div>

        {error && (
          <div
            className="mt-6 rounded-lg border border-behind/40 bg-behind/10 px-4 py-3 text-body-sm text-behind"
            role="alert"
            aria-live="polite"
          >
            {error}
          </div>
        )}
      </div>
    </div>
  )
}
