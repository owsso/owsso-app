import { useEffect, useState } from 'react'
import { useStore } from '../../store'

export function FinanceSettingsPanel() {
  const { financeSummary, loadFinanceSettings, saveFinanceSettings, updateFxRate } = useStore()
  const [legalName, setLegalName] = useState('')
  const [legalTrn, setLegalTrn] = useState('')
  const [taxStandard, setTaxStandard] = useState('')
  const [taxExempt, setTaxExempt] = useState('')
  const [fxRate, setFxRate] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    void loadFinanceSettings()
  }, [loadFinanceSettings])

  useEffect(() => {
    if (!financeSummary) return
    setLegalName(financeSummary.fx.legal_entity_name ?? '')
    setLegalTrn(financeSummary.fx.legal_entity_trn ?? '')
    setTaxStandard(financeSummary.fx.tax_preset_standard ?? '')
    setTaxExempt(financeSummary.fx.tax_preset_exempt ?? '')
    setFxRate(financeSummary.fx.fx_usd_egp ?? '')
  }, [financeSummary])

  const staleness = financeSummary?.fx.staleness

  async function saveLegalAndTax() {
    setSaving(true)
    try {
      await saveFinanceSettings({
        legal_entity_name: legalName,
        legal_entity_trn: legalTrn,
        tax_preset_standard: taxStandard,
        tax_preset_exempt: taxExempt,
      })
    } finally {
      setSaving(false)
    }
  }

  async function saveFx() {
    setSaving(true)
    try {
      await updateFxRate(Number(fxRate))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="p-8">
      <h2 className="text-body-lg font-semibold text-primary-text">Finance defaults</h2>
      <p className="mt-1 max-w-xl text-body-sm text-muted">
        Legal entity, flat tax presets, and manual USD/EGP exchange rate. Base currency is USD; EGP is native for local clients.
      </p>

      {staleness?.showBanner && staleness.message && (
        <div
          className={`mt-4 max-w-xl rounded-lg border px-4 py-3 text-body-sm ${
            staleness.bannerTone === 'red'
              ? 'border-red-500/40 bg-red-500/10 text-red-300'
              : 'border-amber-500/40 bg-amber-500/10 text-amber-200'
          }`}
          role="alert"
        >
          {staleness.message}
        </div>
      )}

      <section className="mt-8 max-w-xl space-y-4">
        <h3 className="text-label font-semibold uppercase tracking-wide text-muted">Legal entity</h3>
        <label className="block text-body-sm text-muted">
          Entity name
          <input
            value={legalName}
            onChange={(e) => setLegalName(e.target.value)}
            className="mt-1 w-full rounded-lg border border-border bg-dark px-3 py-2 text-primary-text"
          />
        </label>
        <label className="block text-body-sm text-muted">
          TRN / tax ID
          <input
            value={legalTrn}
            onChange={(e) => setLegalTrn(e.target.value)}
            className="mt-1 w-full rounded-lg border border-border bg-dark px-3 py-2 text-primary-text"
          />
        </label>
      </section>

      <section className="mt-8 max-w-xl space-y-4">
        <h3 className="text-label font-semibold uppercase tracking-wide text-muted">Tax presets</h3>
        <label className="block text-body-sm text-muted">
          Standard rate (decimal, e.g. 0.14)
          <input
            value={taxStandard}
            onChange={(e) => setTaxStandard(e.target.value)}
            className="mt-1 w-full rounded-lg border border-border bg-dark px-3 py-2 text-primary-text"
          />
        </label>
        <label className="block text-body-sm text-muted">
          Exempt rate
          <input
            value={taxExempt}
            onChange={(e) => setTaxExempt(e.target.value)}
            className="mt-1 w-full rounded-lg border border-border bg-dark px-3 py-2 text-primary-text"
          />
        </label>
        <button
          type="button"
          disabled={saving}
          onClick={() => void saveLegalAndTax()}
          className="rounded-lg border border-border px-4 py-2 text-body-sm hover:bg-surface disabled:opacity-50"
        >
          Save legal &amp; tax
        </button>
      </section>

      <section className="mt-8 max-w-xl space-y-4">
        <h3 className="text-label font-semibold uppercase tracking-wide text-muted">Exchange rate (USD → EGP)</h3>
        <label className="block text-body-sm text-muted">
          Rate
          <input
            value={fxRate}
            onChange={(e) => setFxRate(e.target.value)}
            inputMode="decimal"
            className="mt-1 w-full rounded-lg border border-border bg-dark px-3 py-2 text-primary-text"
          />
        </label>
        {financeSummary?.fx.fx_usd_egp_updated_at && (
          <p className="text-caption text-muted">
            Last updated {new Date(financeSummary.fx.fx_usd_egp_updated_at).toLocaleString()}
            {staleness?.daysOld != null ? ` (${staleness.daysOld} days ago)` : ''}
          </p>
        )}
        <button
          type="button"
          disabled={saving}
          onClick={() => void saveFx()}
          className="rounded-lg bg-accent/20 px-4 py-2 text-body-sm font-medium text-accent hover:bg-accent/30 disabled:opacity-50"
        >
          Update FX rate
        </button>
      </section>
    </div>
  )
}
