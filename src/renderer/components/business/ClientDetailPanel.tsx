import { useEffect, useMemo, useState } from 'react'
import { useStore } from '../../store'
import type { StudioClient } from '../../studio/types'
import { lifecycleLabel } from '../../studio/labels'
import { projectStatusClass, projectStatusLabel } from '../../studio/labels'
import { VirtualizedClientTimeline } from './VirtualizedClientTimeline'
import { TimelineTypeFilter } from './TimelineTypeFilter'

interface ClientDetailPanelProps {
  client: StudioClient
}

export function ClientDetailPanel({ client }: ClientDetailPanelProps) {
  const {
    studioProjects,
    clientTimeline,
    timelineMonths,
    timelineMonth,
    timelineTypeFilter,
    businessDetailLoading,
    setTimelineMonth,
    setTimelineTypeFilter,
    loadClientDetail,
    openProjectModal,
    focusProjectFolder,
    refreshProjectFolder,
    openClientModal,
    deleteClient,
    studioRetainers,
  } = useStore()

  const projects = useMemo(
    () => studioProjects.filter((p) => p.client_id === client.id),
    [studioProjects, client.id]
  )
  const retainers = useMemo(
    () => studioRetainers.filter((r) => r.client_id === client.id),
    [studioRetainers, client.id]
  )

  useEffect(() => {
    void loadClientDetail(client.id)
  }, [client.id, loadClientDetail])

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <header className="border-b border-border px-6 py-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-caption font-mono uppercase tracking-widest text-muted">{client.slug}</p>
            <h2 className="text-heading-sm font-semibold text-primary-text">{client.name}</h2>
            {client.name_ar && (
              <p className="mt-1 text-body-sm text-muted" dir="rtl" lang="ar">
                {client.name_ar}
              </p>
            )}
            <p className="mt-2 text-label text-muted">
              {lifecycleLabel(client.lifecycle_stage)} · {client.currency}
              {client.is_demo && (
                <span className="ml-2 rounded-full bg-[var(--studio-color-demo-muted)] px-2 py-0.5 text-[var(--studio-color-demo)]">
                  Demo
                </span>
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => openClientModal('edit')}
              className="rounded-lg border border-border px-3 py-1.5 text-body-sm hover:bg-surface"
            >
              Edit
            </button>
            <button
              type="button"
              onClick={() => void deleteClient(client.id)}
              className="rounded-lg border border-behind/40 px-3 py-1.5 text-body-sm text-behind hover:bg-behind/10"
            >
              Delete
            </button>
          </div>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <section className="overflow-auto border-b border-border p-6 lg:border-b-0 lg:border-r" aria-labelledby="client-projects-heading">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h3 id="client-projects-heading" className="text-label font-semibold uppercase tracking-wide text-muted">
              Projects
            </h3>
            <button
              type="button"
              onClick={() => openProjectModal(client.id)}
              className="rounded-md bg-accent/15 px-2.5 py-1 text-caption font-medium text-accent hover:bg-accent/25"
            >
              Add project
            </button>
          </div>
          <ul className="space-y-2">
            {projects.map((project) => (
              <li
                key={project.id}
                className="rounded-lg border border-border bg-surface/40 px-3 py-2"
              >
                <button
                  type="button"
                  className="w-full text-left"
                  onClick={() => void focusProjectFolder(project)}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-primary-text">{project.name}</span>
                    <span className={`rounded-full px-2 py-0.5 text-caption ${projectStatusClass(project.status)}`}>
                      {projectStatusLabel(project.status)}
                    </span>
                  </div>
                  {project.folder_missing && (
                    <p className="mt-1 text-caption text-behind">Folder missing on Drive</p>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => void refreshProjectFolder(project.id)}
                  className="mt-2 text-caption text-accent hover:underline"
                >
                  Refresh folder
                </button>
              </li>
            ))}
            {projects.length === 0 && <p className="text-body-sm text-muted">No projects linked.</p>}
          </ul>

          <h3 className="mb-3 mt-8 text-label font-semibold uppercase tracking-wide text-muted">Retainers</h3>
          {retainers.length === 0 ? (
            <p className="text-body-sm text-muted">No retainers for this client yet.</p>
          ) : (
            <ul className="space-y-2">
              {retainers.map((r) => (
                <li key={r.id} className="rounded-lg border border-border px-3 py-2 text-body-sm">
                  <span className="font-medium text-primary-text">{r.name}</span>
                  <span className="ml-2 text-caption text-muted">
                    {r.hours_cap ? `${r.hours_cap}h` : ''}
                    {r.amount_cap ? ` · ${r.currency} ${r.amount_cap}` : ''}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="flex min-h-0 flex-col p-6" aria-labelledby="client-timeline-heading">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h3 id="client-timeline-heading" className="text-label font-semibold uppercase tracking-wide text-muted">
              Timeline
            </h3>
            <TimelineTypeFilter value={timelineTypeFilter} onChange={setTimelineTypeFilter} />
          </div>
          {businessDetailLoading ? (
            <p className="text-body-sm text-muted">Loading timeline…</p>
          ) : (
            <VirtualizedClientTimeline
              events={clientTimeline}
              months={timelineMonths}
              selectedMonth={timelineMonth}
              onSelectMonth={setTimelineMonth}
            />
          )}
        </section>
      </div>
    </div>
  )
}
