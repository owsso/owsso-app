import { useEffect } from 'react'
import { useStore } from '../../store'
import { ResizableSplitPanel } from './ResizableSplitPanel'
import { InvoiceListPanel } from './InvoiceListPanel'
import { InvoiceDetailPanel } from './InvoiceDetailPanel'
import { InvoicePaidCelebration } from './InvoicePaidCelebration'
import { formatMoney } from './finance-types'

function FxBanner() {
  const summary = useStore((s) => s.financeSummary)
  const staleness = summary?.fx.staleness
  if (!staleness?.showBanner || !staleness.message) return null

  const tone =
    staleness.bannerTone === 'red'
      ? 'border-red-500/40 bg-red-500/10 text-red-300'
      : 'border-amber-500/40 bg-amber-500/10 text-amber-200'

  return (
    <div className={`mx-6 mt-4 rounded-lg border px-4 py-3 text-body-sm ${tone}`} role="alert">
      {staleness.message}
    </div>
  )
}

function FinanceTotalsBar() {
  const summary = useStore((s) => s.financeSummary)
  if (!summary) return null

  const entries = Object.entries(summary.invoiceTotalsByCurrency)
  if (entries.length === 0) return null

  return (
    <div className="flex flex-wrap gap-4 border-b border-border px-6 py-3 text-body-sm">
      <span className="text-muted">Approved/sent (live):</span>
      {entries.map(([currency, total]) => (
        <span key={currency} className="font-medium text-primary-text">
          {formatMoney(total, currency)}
        </span>
      ))}
    </div>
  )
}

export function FinanceBusinessPanel() {
  const {
    studioInvoices,
    selectedInvoiceId,
    selectedInvoice,
    financeSummary,
    financeLoading,
    financeSplitRatio,
    showDemoData,
    studioClients,
    loadFinanceData,
    selectInvoice,
    createDraftInvoice,
    setFinanceSplitRatio,
    invoiceSendChannel,
    invoicePaidCelebration,
    setInvoiceSendChannel,
    dismissInvoicePaidCelebration,
    sendSelectedInvoice,
    markSelectedInvoicePaid,
    transitionInvoiceStatus,
  } = useStore()

  useEffect(() => {
    void loadFinanceData()
  }, [loadFinanceData, showDemoData])

  async function handleCreate() {
    const client = studioClients.find((c) => !c.is_demo) ?? studioClients[0]
    if (!client) return
    await createDraftInvoice(client.id)
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <InvoicePaidCelebration
        invoiceNumber={invoicePaidCelebration}
        onDismiss={() => dismissInvoicePaidCelebration()}
      />
      <FinanceTotalsBar />
      <FxBanner />
      <div className="min-h-0 flex-1">
        <ResizableSplitPanel
          ratio={financeSplitRatio}
          onRatioChange={(r) => void setFinanceSplitRatio(r)}
          left={
            <InvoiceListPanel
              invoices={studioInvoices}
              selectedId={selectedInvoiceId}
              loading={financeLoading}
              onSelect={(id) => void selectInvoice(id)}
              onCreate={() => void handleCreate()}
            />
          }
          right={
            <InvoiceDetailPanel
              invoice={selectedInvoice}
              summary={financeSummary}
              loading={financeLoading}
              sendChannel={invoiceSendChannel}
              onSendChannelChange={setInvoiceSendChannel}
              onRefresh={() => void loadFinanceData()}
              onTransition={(to, reason) => transitionInvoiceStatus(to, reason)}
              onSend={() => sendSelectedInvoice()}
              onMarkPaid={() => markSelectedInvoicePaid()}
            />
          }
        />
      </div>
    </div>
  )
}
