import { useEffect, useMemo, useState } from 'react'
import { useStore } from '../../store'
import type { RetainerBurnSnippet } from '@owsso/studio-types'
import type { StudioRetainer } from '../../studio/types'

export function RetainersBusinessPanel() {
  const { studioRetainers, studioClients, loadRetainers, showDemoData, studioLoading } = useStore()
  const [burnById, setBurnById] = useState<Record<string, RetainerBurnSnippet>>({})

  useEffect(() => {
    void loadRetainers()
  }, [loadRetainers, showDemoData])

  const rows = useMemo(() => {
    let list = studioRetainers
    if (!showDemoData) list = list.filter((r) => !r.is_demo)
    return list
  }, [studioRetainers, showDemoData])

  useEffect(() => {
    let cancelled = false
    async function loadBurns(list: StudioRetainer[]) {
      const entries: Record<string, RetainerBurnSnippet> = {}
      await Promise.all(
        list.map(async (r) => {
          const res = await window.api.studio.getRetainerBurn(r.id, showDemoData)
          if (res.ok && res.data) entries[r.id] = res.data as RetainerBurnSnippet
        })
      )
      if (!cancelled) setBurnById(entries)
    }
    if (rows.length > 0) void loadBurns(rows)
    else setBurnById({})
    return () => {
      cancelled = true
    }
  }, [rows, showDemoData])

  const clientNames = useMemo(
    () => Object.fromEntries(studioClients.map((c) => [c.id, c.name])),
    [studioClients]
  )

  if (studioLoading && rows.length === 0) {
    return <p className="p-8 text-body-sm text-muted">Loading retainers…</p>
  }

  if (rows.length === 0) {
    return (
      <div className="flex h-full items-center justify-center p-10">
        <div className="max-w-md text-center">
          <h2 className="text-heading-sm font-semibold text-primary-text">No retainers yet</h2>
          <p className="mt-2 text-body-sm text-muted">
            Retainers appear on client records and in this tab once configured.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full overflow-auto p-6">
      <h2 className="mb-4 text-label font-semibold uppercase tracking-wide text-muted">All retainers</h2>
      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="min-w-full text-body-sm">
          <thead className="bg-surface/60 text-left text-caption uppercase tracking-wide text-muted">
            <tr>
              <th className="px-4 py-3">Retainer</th>
              <th className="px-4 py-3">Client</th>
              <th className="px-4 py-3">Caps</th>
              <th className="px-4 py-3">Burn</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const burn = burnById[r.id]
              return (
                <tr key={r.id} className="border-t border-border">
                  <td className="px-4 py-3 font-medium text-primary-text">{r.name}</td>
                  <td className="px-4 py-3 text-muted">{clientNames[r.client_id] ?? r.client_id}</td>
                  <td className="px-4 py-3 text-muted">
                    {r.hours_cap ? `${r.hours_cap}h` : '—'}
                    {r.amount_cap ? ` / ${r.currency} ${r.amount_cap}` : ''}
                  </td>
                  <td className="px-4 py-3">
                    {burn ? (
                      <div className="min-w-[8rem]">
                        <div className="flex items-center justify-between gap-2 text-caption">
                          <span className={burn.warn_80 ? 'text-amber-300' : 'text-muted'}>
                            {burn.burn_percent}%
                          </span>
                          {burn.warn_80 ? (
                            <span className="rounded bg-amber-500/15 px-1 text-amber-200">Warn</span>
                          ) : null}
                        </div>
                        <div className="mt-1 h-1 overflow-hidden rounded-full bg-border">
                          <div
                            className={`h-full ${burn.warn_80 ? 'bg-amber-400' : 'bg-accent'}`}
                            style={{ width: `${burn.burn_percent}%` }}
                          />
                        </div>
                        {burn.hours_used != null ? (
                          <p className="mt-0.5 text-caption text-muted">{burn.hours_used}h logged</p>
                        ) : null}
                      </div>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 capitalize text-muted">{r.status}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
