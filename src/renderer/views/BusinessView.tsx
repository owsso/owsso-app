import { useEffect } from 'react'
import { useStore } from '../store'
import { ProjectsRootSetupPanel } from '../components/home/ProjectsRootSetupPanel'
import { ClientsBusinessPanel } from '../components/business/ClientsBusinessPanel'
import { RetainersBusinessPanel } from '../components/business/RetainersBusinessPanel'
import { FinanceBusinessPanel } from '../components/business/FinanceBusinessPanel'
import { ClientFormModal } from '../components/business/ClientFormModal'
import { ProjectFormModal } from '../components/business/ProjectFormModal'

const SUB_VIEWS = [
  { id: 'clients' as const, label: 'Clients' },
  { id: 'retainers' as const, label: 'Retainers' },
  { id: 'finance' as const, label: 'Finance' },
]

export function BusinessView() {
  const { studioStatus, businessSubView, setBusinessSubView, loadRetainers, loadFinanceData } = useStore()

  useEffect(() => {
    if (businessSubView === 'retainers') void loadRetainers()
    if (businessSubView === 'finance') void loadFinanceData()
  }, [businessSubView, loadRetainers, loadFinanceData])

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
    <div className="flex h-full flex-col bg-dark">
      <header className="flex-shrink-0 border-b border-border px-6 py-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-caption font-mono uppercase tracking-[0.2em] text-accent">Studio</p>
            <h1 className="text-heading font-semibold text-primary-text">Business</h1>
          </div>
          <nav aria-label="Business sections">
            <div className="inline-flex rounded-lg border border-border bg-surface/40 p-0.5">
              {SUB_VIEWS.map((view) => (
                <button
                  key={view.id}
                  type="button"
                  onClick={() => void setBusinessSubView(view.id)}
                  aria-current={businessSubView === view.id ? 'page' : undefined}
                  className={`rounded-md px-3 py-1.5 text-label font-medium ${
                    businessSubView === view.id
                      ? 'bg-accent/15 text-accent'
                      : 'text-muted hover:text-primary-text'
                  }`}
                >
                  {view.label}
                </button>
              ))}
            </div>
          </nav>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-hidden">
        {businessSubView === 'clients' ? (
          <ClientsBusinessPanel />
        ) : businessSubView === 'retainers' ? (
          <RetainersBusinessPanel />
        ) : (
          <FinanceBusinessPanel />
        )}
      </div>

      <ClientFormModal />
      <ProjectFormModal />
    </div>
  )
}
