import type { TrackerDiffEntry } from '@owsso/studio-data'

export interface TrackerDiffModalProps {
  title: string
  templateId?: string | null
  diff: TrackerDiffEntry[]
  onConfirm: () => void
  onCancel: () => void
  confirming?: boolean
}

function diffKindLabel(kind: TrackerDiffEntry['kind']): string {
  if (kind === 'add') return 'Added'
  if (kind === 'remove') return 'Removed'
  return 'Changed'
}

export function TrackerDiffModal({
  title,
  templateId,
  diff,
  onConfirm,
  onCancel,
  confirming = false,
}: TrackerDiffModalProps) {
  return (
    <div className="task-modal-backdrop" onClick={onCancel} role="presentation">
      <div
        className="task-modal-sheet tracker-diff-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tracker-diff-title"
      >
        <header className="task-modal-header">
          <div className="task-modal-header-top">
            <div className="min-w-0 flex-1">
              <p className="task-modal-eyebrow">Before vs after</p>
              <h3 id="tracker-diff-title" className="task-modal-title">
                {title}
              </h3>
              {templateId ? (
                <p className="text-caption font-mono text-muted mt-1">Template: {templateId}</p>
              ) : null}
            </div>
            <button type="button" onClick={onCancel} className="settings-close-btn flex-shrink-0" aria-label="Close">
              <X size={16} strokeWidth={2} />
            </button>
          </div>
        </header>

        <div className="task-modal-body tracker-diff-body">
          {diff.length === 0 ? (
            <p className="text-body-sm text-muted">No structural changes detected — tracker already matches the template.</p>
          ) : (
            <div className="tracker-diff-table-wrap">
              <table className="tracker-diff-table">
                <thead>
                  <tr>
                    <th scope="col">Path</th>
                    <th scope="col">Before</th>
                    <th scope="col">After</th>
                  </tr>
                </thead>
                <tbody>
                  {diff.map((entry) => (
                    <tr key={`${entry.path}-${entry.kind}`}>
                      <td>
                        <span className={`tracker-diff-kind tracker-diff-kind--${entry.kind}`}>
                          {diffKindLabel(entry.kind)}
                        </span>
                        <code className="tracker-diff-path">{entry.path}</code>
                      </td>
                      <td className="tracker-diff-cell">{entry.before ?? '—'}</td>
                      <td className="tracker-diff-cell">{entry.after ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <footer className="task-modal-footer">
          <div className="task-modal-footer-actions">
            <button type="button" onClick={onCancel} className="task-modal-btn task-modal-btn--ghost" disabled={confirming}>
              Cancel
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="task-modal-btn task-modal-btn--primary"
              disabled={confirming}
            >
              {confirming ? 'Writing…' : 'Apply to tracker'}
            </button>
          </div>
        </footer>
      </div>
    </div>
  )
}
