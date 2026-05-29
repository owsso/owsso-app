import type { Invoice, InvoiceStatus } from '@owsso/studio-types'
import type { FxStalenessResult } from '@owsso/studio-data'

export interface StudioInvoice extends Invoice {
  client_name?: string
}

export interface FinanceSummaryState {
  ledgerTotalsByCurrency: Record<string, number>
  invoiceTotalsByCurrency: Record<string, number>
  fx: {
    legal_entity_name: string | null
    legal_entity_trn: string | null
    tax_preset_standard: string | null
    tax_preset_exempt: string | null
    fx_usd_egp: string | null
    fx_usd_egp_updated_at: string | null
    rate: number | null
    staleness: FxStalenessResult
  }
}

export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  draft: 'Draft',
  approved: 'Approved',
  sent: 'Sent',
  paid: 'Paid',
  void: 'Void',
  rejected: 'Rejected',
}

export function formatMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(amount)
  } catch {
    return `${currency} ${amount.toFixed(2)}`
  }
}

export function convertedTotalHint(
  amount: number,
  from: 'USD' | 'EGP',
  rate: number | null,
  staleness: FxStalenessResult
): string | null {
  if (from === 'EGP' || rate == null || staleness.suppressConverted) return null
  const converted = amount * rate
  return `≈ ${formatMoney(converted, 'EGP')}`
}
