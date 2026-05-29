import { X } from 'lucide-react'
import { useStore } from '../../store'

const SHORTCUTS = [
  { keys: '⌘0 – ⌘5', action: 'Switch main tabs (Home → Calendar)' },
  { keys: '⌘,', action: 'Open Settings' },
  { keys: '⌘K', action: 'Global search palette' },
  { keys: '⌘.', action: 'Engage agent kill-switch' },
  { keys: '?', action: 'This help overlay' },
  { keys: 'Esc', action: 'Close overlays / modals' },
]

const GLOSSARY = [
  { term: 'Today cockpit', def: 'Read-only SQLite aggregation — never writes tracker JSON.' },
  { term: 'task_index', def: 'Cached task rows per project for focus ranking and search.' },
  { term: 'Kill-switch', def: 'Halts MCP start_task until released from Home or Settings.' },
  { term: 'Needs send', def: 'Approved invoices with no sent_at timestamp.' },
  { term: 'Drafts to review', def: 'Agent-created invoice drafts awaiting human approval.' },
]

export function HelpOverlay() {
  const helpOpen = useStore((s) => s.helpOpen)
  const setHelpOpen = useStore((s) => s.setHelpOpen)

  if (!helpOpen) return null

  return (
    <div
      className="fixed inset-0 z-[210] flex items-center justify-center bg-black/65 px-4"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setHelpOpen(false)
      }}
    >
      <div
        className="max-h-[85vh] w-full max-w-lg overflow-auto rounded-xl border border-border bg-dark p-6 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="help-overlay-title"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 id="help-overlay-title" className="text-heading font-semibold text-primary-text">
              Keyboard shortcuts
            </h2>
            <p className="mt-1 text-body-sm text-muted">Press ? anytime to toggle this sheet.</p>
          </div>
          <button
            type="button"
            onClick={() => setHelpOpen(false)}
            className="rounded p-1 text-muted hover:text-primary-text"
            aria-label="Close help"
          >
            <X size={18} />
          </button>
        </div>

        <table className="mb-6 w-full text-body-sm">
          <tbody>
            {SHORTCUTS.map((row) => (
              <tr key={row.keys} className="border-b border-border/60">
                <td className="py-2 pr-4 font-mono text-accent">{row.keys}</td>
                <td className="py-2 text-primary-text">{row.action}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h3 className="mb-2 text-label font-semibold uppercase tracking-wide text-muted">Glossary</h3>
        <dl className="space-y-2">
          {GLOSSARY.map((g) => (
            <div key={g.term}>
              <dt className="text-body-sm font-medium text-primary-text">{g.term}</dt>
              <dd className="text-caption text-muted">{g.def}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  )
}
