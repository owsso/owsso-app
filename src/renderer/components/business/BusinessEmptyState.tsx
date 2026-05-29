interface BusinessEmptyStateProps {
  onAddClient: () => void
  onImportLead?: () => void
  onPurgeDemo?: () => void
  showPurge?: boolean
}

export function BusinessEmptyState({
  onAddClient,
  onImportLead,
  onPurgeDemo,
  showPurge,
}: BusinessEmptyStateProps) {
  return (
    <div className="flex h-full items-center justify-center p-10">
      <div className="max-w-md rounded-2xl border border-dashed border-border bg-panel/40 p-10 text-center">
        <h2 className="text-heading-sm font-semibold text-primary-text">No clients yet</h2>
        <p className="mt-3 text-body-sm text-muted">
          Add your first client or import from a CRM lead to start managing projects and retainers.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onAddClient}
            className="rounded-lg bg-accent px-4 py-2 text-body-sm font-medium text-dark hover:opacity-90"
          >
            Add first client
          </button>
          {onImportLead && (
            <button
              type="button"
              onClick={onImportLead}
              className="rounded-lg border border-border px-4 py-2 text-body-sm text-primary-text hover:bg-surface"
            >
              Import from CRM lead
            </button>
          )}
          {showPurge && onPurgeDemo && (
            <button
              type="button"
              onClick={() => void onPurgeDemo()}
              className="rounded-lg border border-[var(--studio-color-demo)]/40 px-4 py-2 text-body-sm text-[var(--studio-color-demo)] hover:bg-[var(--studio-color-demo-muted)]"
            >
              Purge demo data
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
