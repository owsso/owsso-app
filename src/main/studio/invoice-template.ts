import type { InvoiceLine } from '@owsso/studio-types'

export interface InvoiceTemplateData {
  number: string
  status: string
  issued_at: string | null
  client_name: string
  legal_entity_name: string
  legal_entity_trn: string | null
  currency: string
  subtotal: number
  tax_total: number
  total: number
  tax_rate: number | null
  lines: InvoiceLine[]
  notes: string | null
}

function money(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount)
  } catch {
    return `${currency} ${amount.toFixed(2)}`
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function renderInvoiceHtml(data: InvoiceTemplateData): string {
  const lineRows = data.lines
    .map(
      (line) => `
      <tr>
        <td>${escapeHtml(line.description)}</td>
        <td class="num">${line.quantity}</td>
        <td class="num">${money(line.unit_price, line.currency)}</td>
        <td class="num">${line.tax_rate != null ? `${(line.tax_rate * 100).toFixed(1)}%` : '—'}</td>
        <td class="num">${money(line.quantity * line.unit_price, line.currency)}</td>
      </tr>`
    )
    .join('')

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Invoice ${escapeHtml(data.number)}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: 'Segoe UI', system-ui, sans-serif;
      font-size: 11pt;
      line-height: 1.45;
      color: #111827;
      background: #ffffff;
      margin: 0;
      padding: 32px 40px;
    }
    h1 { font-size: 22pt; margin: 0 0 4px; color: #0f172a; }
    .muted { color: #475569; font-size: 10pt; }
    .header { display: flex; justify-content: space-between; gap: 24px; margin-bottom: 28px; }
    .entity { text-align: right; max-width: 45%; }
    table { width: 100%; border-collapse: collapse; margin-top: 16px; }
    th, td { padding: 8px 10px; border-bottom: 1px solid #e2e8f0; text-align: left; }
    th { font-size: 9pt; text-transform: uppercase; letter-spacing: 0.04em; color: #334155; background: #f8fafc; }
    td.num { text-align: right; font-variant-numeric: tabular-nums; }
    .totals { margin-top: 20px; margin-left: auto; width: 280px; }
    .totals div { display: flex; justify-content: space-between; padding: 4px 0; }
    .totals .grand { font-size: 13pt; font-weight: 700; color: #0f172a; border-top: 2px solid #0f172a; margin-top: 8px; padding-top: 8px; }
    .notes { margin-top: 24px; padding: 12px 14px; background: #f8fafc; border-radius: 6px; color: #334155; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1>Invoice</h1>
      <p class="muted"><strong>${escapeHtml(data.number)}</strong></p>
      <p class="muted">Bill to: ${escapeHtml(data.client_name)}</p>
      ${data.issued_at ? `<p class="muted">Issued: ${escapeHtml(new Date(data.issued_at).toLocaleDateString())}</p>` : ''}
    </div>
    <div class="entity">
      <p><strong>${escapeHtml(data.legal_entity_name)}</strong></p>
      ${data.legal_entity_trn ? `<p class="muted">TRN ${escapeHtml(data.legal_entity_trn)}</p>` : ''}
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Description</th>
        <th class="num">Qty</th>
        <th class="num">Unit</th>
        <th class="num">Tax</th>
        <th class="num">Amount</th>
      </tr>
    </thead>
    <tbody>${lineRows}</tbody>
  </table>
  <div class="totals">
    <div><span>Subtotal</span><span>${money(data.subtotal, data.currency)}</span></div>
    <div><span>Tax</span><span>${money(data.tax_total, data.currency)}</span></div>
    <div class="grand"><span>Total</span><span>${money(data.total, data.currency)}</span></div>
  </div>
  ${data.notes ? `<div class="notes"><strong>Notes</strong><br/>${escapeHtml(data.notes)}</div>` : ''}
</body>
</html>`
}
