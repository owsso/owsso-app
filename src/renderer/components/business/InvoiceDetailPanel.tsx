import { useState } from 'react'
import type { InvoiceStatus, SendChannel } from '@owsso/studio-types'
import type { StudioInvoice } from './finance-types'
import { INVOICE_STATUS_LABELS, convertedTotalHint, formatMoney } from './finance-types'
import type { FinanceSummaryState } from './finance-types'

interface InvoiceDetailPanelProps {
  invoice: StudioInvoice | null
  summary: FinanceSummaryState | null
  loading: boolean
  sendChannel: SendChannel
  onSendChannelChange: (channel: SendChannel) => void
  onTransition: (to: InvoiceStatus, rejectionReason?: string) => Promise<void>
  onSend: () => Promise<void>
  onMarkPaid: () => Promise<void>
  onRefresh: () => void
}

export function InvoiceDetailPanel({
  invoice,
  summary,
  loading,
  sendChannel,
  onSendChannelChange,
  onTransition,
  onSend,
  onMarkPaid,
  onRefresh,
}: InvoiceDetailPanelProps) {
  const [rejectReason, setRejectReason] = useState('')
  const [busy, setBusy] = useState(false)

  if (loading && !invoice) {
    return <p className="p-6 text-body-sm text-muted">Loading invoice…</p>
  }

  if (!invoice) {
    return (
      <div className="flex h-full items-center justify-center p-8 text-center">
        <p className="max-w-sm text-body-sm text-muted">Select an invoice to review lines, tax, and lifecycle actions.</p>
      </div>
    )
  }

  const fx = summary?.fx
  const hint =
    fx?.rate != null && fx.staleness
      ? convertedTotalHint(invoice.total, invoice.currency, fx.rate, fx.staleness)
      : null

  async function runTransition(to: InvoiceStatus) {
    setBusy(true)
    try {
      await onTransition(to, to === 'rejected' ? rejectReason : undefined)
      setRejectReason('')
    } finally {
      setBusy(false)
    }
  }

  async function runSend() {
    setBusy(true)
    try {
      await onSend()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex h-full flex-col overflow-auto">
      <header className="border-b border-border px-6 py-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-caption font-mono uppercase tracking-wide text-muted">{invoice.client_name}</p>
            <h2 className="text-heading-sm font-semibold text-primary-text">{invoice.number}</h2>
            <p className="mt-1 text-body-sm text-muted">
              {INVOICE_STATUS_LABELS[invoice.status]} · {invoice.created_by}
            </p>
          </div>
          <div className="text-right">
            <p className="text-heading font-semibold text-primary-text">{formatMoney(invoice.total, invoice.currency)}</p>
            {hint && <p className="text-caption text-muted">{hint}</p>}
            {fx?.staleness.suppressConverted && invoice.currency === 'USD' && (
              <p className="text-caption text-red-400">Converted totals hidden — FX stale</p>
            )}
          </div>
        </div>
      </header>

      <section className="border-b border-border px-6 py-4">
        <h3 className="text-label font-semibold uppercase tracking-wide text-muted">Line items</h3>
        <table className="mt-3 w-full text-body-sm">
          <thead className="text-left text-caption uppercase text-muted">
            <tr>
              <th className="pb-2">Description</th>
              <th className="pb-2 text-right">Qty</th>
              <th className="pb-2 text-right">Unit</th>
              <th className="pb-2 text-right">Tax</th>
            </tr>
          </thead>
          <tbody>
            {invoice.lines.map((line) => (
              <tr key={line.id} className="border-t border-border/50">
                <td className="py-2 text-primary-text">{line.description}</td>
                <td className="py-2 text-right text-muted">{line.quantity}</td>
                <td className="py-2 text-right text-muted">{formatMoney(line.unit_price, line.currency)}</td>
                <td className="py-2 text-right text-muted">
                  {line.tax_rate != null ? `${(line.tax_rate * 100).toFixed(1)}%` : 'default'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-4 flex justify-end gap-6 text-body-sm">
          <span className="text-muted">Subtotal {formatMoney(invoice.subtotal, invoice.currency)}</span>
          <span className="text-muted">Tax {formatMoney(invoice.tax_total, invoice.currency)}</span>
        </div>
      </section>

      {invoice.rejection_reason && (
        <section className="border-b border-border px-6 py-4">
          <h3 className="text-label font-semibold uppercase tracking-wide text-red-400">Rejection reason</h3>
          <p className="mt-2 text-body-sm text-primary-text">{invoice.rejection_reason}</p>
        </section>
      )}

      {invoice.notes && (
        <section className="border-b border-border px-6 py-4">
          <h3 className="text-label font-semibold uppercase tracking-wide text-muted">Notes</h3>
          <p className="mt-2 text-body-sm text-primary-text">{invoice.notes}</p>
        </section>
      )}

      <footer className="mt-auto flex flex-col gap-3 px-6 py-4">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={onRefresh} className="rounded-lg border border-border px-3 py-2 text-body-sm hover:bg-surface">
            Refresh
          </button>
          {invoice.status === 'draft' && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => void runTransition('approved')}
                className="rounded-lg bg-accent/20 px-3 py-2 text-body-sm font-medium text-accent hover:bg-accent/30 disabled:opacity-50"
              >
                Approve &amp; generate PDF
              </button>
              <div className="flex w-full flex-wrap items-end gap-2 sm:w-auto">
                <label className="flex flex-1 flex-col text-caption text-muted">
                  Rejection reason
                  <input
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    className="mt-1 rounded border border-border bg-dark px-2 py-1.5 text-body-sm text-primary-text"
                    placeholder="Required to reject agent draft"
                  />
                </label>
                <button
                  type="button"
                  disabled={busy || !rejectReason.trim()}
                  onClick={() => void runTransition('rejected')}
                  className="rounded-lg border border-red-500/40 px-3 py-2 text-body-sm text-red-400 hover:bg-red-500/10 disabled:opacity-50"
                >
                  Reject
                </button>
              </div>
            </>
          )}
        </div>

        {invoice.status === 'approved' && (
          <div className="flex flex-wrap items-end gap-2 rounded-lg border border-border bg-surface/20 p-3">
            <label className="text-caption text-muted">
              Send via
              <select
                value={sendChannel}
                onChange={(e) => onSendChannelChange(e.target.value as SendChannel)}
                className="ml-2 rounded border border-border bg-dark px-2 py-1 text-body-sm text-primary-text"
              >
                <option value="email">Email (mailto)</option>
                <option value="whatsapp">WhatsApp (wa.me)</option>
              </select>
            </label>
            <button
              type="button"
              disabled={busy}
              onClick={() => void runSend()}
              className="rounded-lg bg-accent/20 px-3 py-2 text-body-sm font-medium text-accent"
            >
              Send invoice
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void runTransition('void')}
              className="rounded-lg border border-border px-3 py-2 text-body-sm text-muted hover:text-primary-text"
            >
              Void
            </button>
          </div>
        )}

        {invoice.status === 'sent' && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void onMarkPaid()}
              className="rounded-lg bg-emerald-500/20 px-3 py-2 text-body-sm font-medium text-emerald-300"
            >
              Mark paid
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void runTransition('void')}
              className="rounded-lg border border-border px-3 py-2 text-body-sm text-muted hover:text-primary-text"
            >
              Void
            </button>
          </div>
        )}
      </footer>
    </div>
  )
}
