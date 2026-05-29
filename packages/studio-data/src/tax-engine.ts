export interface TaxLineInput {
  quantity: number
  unit_price: number
  tax_rate?: number | null
}

export function computeLineTax(line: TaxLineInput, defaultTaxRate: number | null): number {
  const rate = line.tax_rate ?? defaultTaxRate ?? 0
  const sub = line.quantity * line.unit_price
  return sub * rate
}

export function computeInvoiceTotals(
  lines: TaxLineInput[],
  defaultTaxRate: number | null
): { subtotal: number; tax_total: number; total: number } {
  let subtotal = 0
  let tax_total = 0
  for (const line of lines) {
    const lineSub = line.quantity * line.unit_price
    subtotal += lineSub
    tax_total += computeLineTax(line, defaultTaxRate)
  }
  return {
    subtotal: roundMoney(subtotal),
    tax_total: roundMoney(tax_total),
    total: roundMoney(subtotal + tax_total),
  }
}

function roundMoney(n: number): number {
  return Math.round(n * 100) / 100
}

export function getClientDefaultTaxRate(
  clientTaxRate: number | null | undefined,
  presetStandard: number | null | undefined
): number | null {
  if (clientTaxRate != null) return clientTaxRate
  if (presetStandard != null) return presetStandard
  return null
}
