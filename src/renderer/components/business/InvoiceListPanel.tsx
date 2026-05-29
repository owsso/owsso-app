import { useStore } from '../../store'
import type { StudioInvoice } from './finance-types'
import { INVOICE_STATUS_LABELS, formatMoney } from './finance-types'

interface InvoiceListPanelProps {
  invoices: StudioInvoice[]
  selectedId: string | null
  loading: boolean
  onSelect: (id: string) => void
  onCreate: () => void
}

export function InvoiceListPanel({ invoices, selectedId, loading, onSelect, onCreate }: InvoiceListPanelProps) {
  const showDemoData = useStore((s) => s.showDemoData)

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className="text-label font-semibold uppercase tracking-wide text-muted">Invoices</h2>
        <button
          type="button"
          onClick={onCreate}
          className="rounded-md bg-accent/15 px-2.5 py-1 text-caption font-medium text-accent hover:bg-accent/25"
        >
          New draft
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        {loading && invoices.length === 0 ? (
          <p className="p-4 text-body-sm text-muted">Loading invoices…</p>
        ) : invoices.length === 0 ? (
          <p className="p-4 text-body-sm text-muted">No invoices yet.</p>
        ) : (
          <ul>
            {invoices.map((inv) => (
              <li key={inv.id}>
                <button
                  type="button"
                  onClick={() => onSelect(inv.id)}
                  aria-current={selectedId === inv.id ? 'true' : undefined}
                  className={`w-full border-b border-border/60 px-4 py-3 text-left transition-colors ${
                    selectedId === inv.id ? 'bg-accent/10' : 'hover:bg-surface/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium text-primary-text">{inv.number}</p>
                      <p className="text-caption text-muted">{inv.client_name ?? 'Client'}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-body-sm font-medium text-primary-text">{formatMoney(inv.total, inv.currency)}</p>
                      <p className="text-caption text-muted">{INVOICE_STATUS_LABELS[inv.status]}</p>
                    </div>
                  </div>
                  {inv.is_demo && showDemoData && (
                    <span className="mt-1 inline-block rounded bg-[var(--studio-color-demo)]/15 px-1.5 py-0.5 text-caption text-[var(--studio-color-demo)]">
                      demo
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
