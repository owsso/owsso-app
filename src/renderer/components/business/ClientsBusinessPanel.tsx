import { useMemo } from 'react'
import { useStore } from '../../store'
import { LifecycleFilterBar } from './LifecycleFilterBar'
import { ClientDetailPanel } from './ClientDetailPanel'
import { BusinessEmptyState } from './BusinessEmptyState'
import { lifecycleLabel } from '../../studio/labels'

export function ClientsBusinessPanel() {
  const {
    studioClients,
    studioLoading,
    showDemoData,
    lifecycleFilter,
    setLifecycleFilter,
    selectedBusinessClientId,
    selectBusinessClient,
    openClientModal,
    purgeDemoData,
    showToast,
  } = useStore()

  const filteredClients = useMemo(() => {
    let list = studioClients
    if (!showDemoData) list = list.filter((c) => !c.is_demo)
    if (lifecycleFilter) list = list.filter((c) => c.lifecycle_stage === lifecycleFilter)
    return list.sort((a, b) => a.name.localeCompare(b.name))
  }, [studioClients, showDemoData, lifecycleFilter])

  const selected = filteredClients.find((c) => c.id === selectedBusinessClientId) ??
    studioClients.find((c) => c.id === selectedBusinessClientId) ??
    null

  const hasOnlyDemo = !showDemoData && studioClients.every((c) => c.is_demo)
  const isEmpty = filteredClients.length === 0

  if (studioLoading && studioClients.length === 0) {
    return <p className="p-8 text-body-sm text-muted">Loading clients…</p>
  }

  if (isEmpty) {
    return (
      <BusinessEmptyState
        onAddClient={() => openClientModal('create')}
        onImportLead={() => showToast('CRM import lands in a later milestone.', 'info')}
        onPurgeDemo={() => purgeDemoData()}
        showPurge={hasOnlyDemo || showDemoData}
      />
    )
  }

  return (
    <div className="flex h-full min-h-0">
      <aside className="flex w-72 flex-shrink-0 flex-col border-r border-border">
        <div className="border-b border-border p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-label font-semibold uppercase tracking-wide text-muted">Clients</h2>
            <button
              type="button"
              onClick={() => openClientModal('create')}
              className="rounded-md bg-accent/15 px-2 py-1 text-caption font-medium text-accent"
            >
              Add
            </button>
          </div>
          <LifecycleFilterBar value={lifecycleFilter} onChange={setLifecycleFilter} />
        </div>
        <ul className="flex-1 overflow-auto p-2" role="listbox" aria-label="Clients">
          {filteredClients.map((client) => {
            const active = client.id === selectedBusinessClientId
            return (
              <li key={client.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => void selectBusinessClient(client.id)}
                  className={`mb-1 w-full rounded-lg px-3 py-2 text-left transition-colors ${
                    active ? 'bg-accent/15 text-accent' : 'hover:bg-surface text-primary-text'
                  }`}
                >
                  <span className="block truncate font-medium">{client.name}</span>
                  {client.name_ar && (
                    <span className="block truncate text-caption text-muted" dir="rtl" lang="ar">
                      {client.name_ar}
                    </span>
                  )}
                  <span className="mt-0.5 block text-caption text-muted">
                    {lifecycleLabel(client.lifecycle_stage)}
                    {client.is_demo && ' · Demo'}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </aside>

      <div className="min-w-0 flex-1">
        {selected ? (
          <ClientDetailPanel client={selected} />
        ) : (
          <div className="flex h-full items-center justify-center p-8 text-body-sm text-muted">
            Select a client to view projects and timeline.
          </div>
        )}
      </div>
    </div>
  )
}
