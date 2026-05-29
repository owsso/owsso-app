import { AppearanceSettingsPanel } from '../components/AppearanceSettingsPanel'
import { FinanceSettingsPanel } from '../components/settings/FinanceSettingsPanel'
import { TrackerDiffModal } from '../components/TrackerDiffModal'
import { loadTrackerFromWorkspace, useStore } from '../store'
import type { SettingsTabId } from '../studio/types'
import { useState } from 'react'
import type { TrackerDiffEntry } from '@owsso/studio-data'

const TABS: { id: SettingsTabId; label: string }[] = [
  { id: 'appearance', label: 'Appearance' },
  { id: 'profile', label: 'Profile' },
  { id: 'finance', label: 'Finance' },
  { id: 'crm', label: 'CRM' },
  { id: 'mcp', label: 'MCP' },
  { id: 'diagnostics', label: 'Diagnostics' },
]

const FONT_OPTIONS = [
  { id: 'inter', label: 'Inter' },
  { id: 'jetbrains-mono', label: 'JetBrains Mono' },
  { id: 'noto-arabic', label: 'Noto Sans Arabic' },
]

function DiagnosticsTrackerRegenerate() {
  const [open, setOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [templateId, setTemplateId] = useState<string | null>(null)
  const [diff, setDiff] = useState<TrackerDiffEntry[]>([])
  const [pendingAfter, setPendingAfter] = useState<unknown>(null)

  async function handlePreview() {
    const res = await window.api.tracker.previewRegenerate()
    if (!res.success || !res.preview) {
      useStore.getState().showToast(res.error ?? 'Preview failed', 'error')
      return
    }
    if (res.preview.parserVersion !== 2) {
      useStore.getState().showToast('Template diff preview requires parser_version 2.', 'info')
      return
    }
    setTemplateId(res.preview.templateId)
    setDiff(res.preview.diff)
    setPendingAfter(res.preview.after)
    setOpen(true)
  }

  async function handleConfirm() {
    if (!pendingAfter) return
    setConfirming(true)
    try {
      const res = await window.api.tracker.commitRegenerate(JSON.stringify(pendingAfter))
      if (!res.success) {
        useStore.getState().showToast(res.error ?? 'Write failed', 'error')
        return
      }
      await loadTrackerFromWorkspace()
      useStore.getState().showToast('Tracker updated from template.', 'success')
      setOpen(false)
    } finally {
      setConfirming(false)
    }
  }

  return (
    <>
      <button
        type="button"
        className="rounded-lg border border-border px-4 py-2 text-body-sm hover:bg-surface"
        onClick={() => void handlePreview()}
      >
        Preview template tracker diff
      </button>
      {open ? (
        <TrackerDiffModal
          title="Apply template pipeline"
          templateId={templateId}
          diff={diff}
          confirming={confirming}
          onCancel={() => setOpen(false)}
          onConfirm={() => void handleConfirm()}
        />
      ) : null}
    </>
  )
}

function PlaceholderTab({ title, body }: { title: string; body: string }) {
  return (
    <div className="p-8">
      <h2 className="text-body-lg font-semibold text-primary-text">{title}</h2>
      <p className="mt-2 max-w-xl text-body-sm text-muted">{body}</p>
    </div>
  )
}

export function SettingsView() {
  const {
    settingsTab,
    setSettingsTab,
    showDemoData,
    setShowDemoData,
    studioStatus,
    purgeDemoData,
  } = useStore()

  async function applyFont(id: string) {
    document.documentElement.dataset.font = id
    await window.api.studio.setSettings({ font_family: id })
  }

  return (
    <div className="flex h-full bg-dark" data-testid="settings-view">
      <nav className="w-52 flex-shrink-0 border-r border-border px-3 py-6" aria-label="Settings sections">
        <h1 id="settings-title" className="px-3 text-heading-sm font-semibold text-primary-text">
          Settings
        </h1>
        <ul className="mt-6 space-y-1">
          {TABS.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => void setSettingsTab(t.id)}
                aria-current={settingsTab === t.id ? 'page' : undefined}
                className={`w-full rounded-lg px-3 py-2 text-left text-body-sm transition-colors ${
                  settingsTab === t.id
                    ? 'bg-accent/15 text-accent font-medium'
                    : 'text-muted hover:bg-surface hover:text-primary-text'
                }`}
              >
                {t.label}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div className="flex-1 overflow-auto" id="settings-main" role="region" aria-labelledby="settings-title">
        {settingsTab === 'appearance' && (
          <div className="p-6">
            <section className="mb-8 max-w-xl">
              <h2 className="text-body-lg font-semibold text-primary-text">Font</h2>
              <p className="mt-1 text-body-sm text-muted">UI typeface (3 bundled options).</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {FONT_OPTIONS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => void applyFont(f.id)}
                    className="rounded-lg border border-border px-3 py-2 text-body-sm text-muted hover:text-primary-text"
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </section>

            <section className="mb-8 max-w-xl">
              <h2 className="text-body-lg font-semibold text-primary-text">Demo data</h2>
              <label className="mt-3 flex items-center gap-3 text-body-sm text-primary-text">
                <input
                  id="settings-show-demo-data"
                  type="checkbox"
                  checked={showDemoData}
                  onChange={(e) => void setShowDemoData(e.target.checked)}
                  className="h-4 w-4 rounded border-border"
                />
                Show demo data in Home grid
              </label>
              {!showDemoData && (studioStatus?.demoCount ?? 0) > 0 && (
                <button
                  type="button"
                  className="mt-3 rounded-lg border border-[var(--studio-color-demo)]/40 px-3 py-2 text-body-sm text-[var(--studio-color-demo)]"
                  onClick={() => void purgeDemoData()}
                >
                  Purge demo partition
                </button>
              )}
            </section>

            <AppearanceSettingsPanel embedded />
          </div>
        )}

        {settingsTab === 'profile' && (
          <PlaceholderTab title="Profile" body="Operator profile, timezone override, and display name — Phase B shell." />
        )}

        {settingsTab === 'finance' && <FinanceSettingsPanel />}

        {settingsTab === 'crm' && (
          <PlaceholderTab title="CRM" body="Lifecycle defaults and CRM import preferences — Phase B shell." />
        )}

        {settingsTab === 'mcp' && (
          <PlaceholderTab title="MCP" body="Agent tool boundaries and MCP server paths — Phase G." />
        )}

        {settingsTab === 'diagnostics' && (
          <div className="p-8">
            <h2 className="text-body-lg font-semibold text-primary-text">Diagnostics</h2>
            <p className="mt-2 text-body-sm text-muted">DB: {studioStatus?.dbPath ?? '—'}</p>
            <p className="mt-1 text-body-sm text-muted">Schema v{studioStatus?.schemaVersion ?? '—'}</p>
            <label className="mt-4 flex items-center gap-2 text-body-sm text-primary-text">
              <input id="diag-verbose-pii" type="checkbox" className="h-4 w-4 rounded border-border" />
              Verbose logs (include PII)
            </label>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                className="rounded-lg border border-border px-4 py-2 text-body-sm hover:bg-surface"
                onClick={async () => {
                  const verbose = (document.getElementById('diag-verbose-pii') as HTMLInputElement)?.checked
                  const res = await window.api.studio.exportDiagnostics({ verbosePii: verbose })
                  if (res.ok) {
                    useStore.getState().showToast(`Exported to ${res.data.zipPath}`, 'success')
                  } else {
                    useStore.getState().showToast(res.error, 'error')
                  }
                }}
              >
                Export diagnostic zip
              </button>
              <button
                type="button"
                className="rounded-lg border border-border px-4 py-2 text-body-sm hover:bg-surface"
                onClick={async () => {
                  const verbose = (document.getElementById('diag-verbose-pii') as HTMLInputElement)?.checked
                  const res = await window.api.studio.exportSnapshot({ verbosePii: verbose })
                  if (res.ok) {
                    useStore.getState().showToast('Studio snapshot copied to clipboard JSON.', 'success')
                    await navigator.clipboard.writeText(JSON.stringify(res.data, null, 2))
                  } else {
                    useStore.getState().showToast(res.error, 'error')
                  }
                }}
              >
                Export studio snapshot JSON
              </button>
              <DiagnosticsTrackerRegenerate />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
