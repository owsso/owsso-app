import { useEffect, useState } from 'react'
import { useStore } from '../../store'
import { LIFECYCLE_STAGES } from '../../studio/types'
import { lifecycleLabel } from '../../studio/labels'

export function ClientFormModal() {
  const {
    clientModalOpen,
    clientModalMode,
    closeClientModal,
    createClient,
    updateClient,
    selectedBusinessClientId,
    studioClients,
  } = useStore()

  const existing = studioClients.find((c) => c.id === selectedBusinessClientId) ?? null

  const [name, setName] = useState('')
  const [nameAr, setNameAr] = useState('')
  const [lifecycleStage, setLifecycleStage] = useState('lead')
  const [currency, setCurrency] = useState<'USD' | 'EGP'>('USD')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!clientModalOpen) return
    if (clientModalMode === 'edit' && existing) {
      setName(existing.name)
      setNameAr(existing.name_ar ?? '')
      setLifecycleStage(existing.lifecycle_stage)
      setCurrency(existing.currency as 'USD' | 'EGP')
      setEmail(existing.email ?? '')
      setPhone(existing.phone ?? '')
      setNotes(existing.notes ?? '')
    } else {
      setName('')
      setNameAr('')
      setLifecycleStage('lead')
      setCurrency('USD')
      setEmail('')
      setPhone('')
      setNotes('')
    }
  }, [clientModalOpen, clientModalMode, existing])

  if (!clientModalOpen) return null

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        name,
        name_ar: nameAr || null,
        lifecycle_stage: lifecycleStage,
        currency,
        email: email || null,
        phone: phone || null,
        notes: notes || null,
      }
      const ok =
        clientModalMode === 'edit' && existing
          ? await updateClient(existing.id, existing.updated_at, payload)
          : await createClient(payload)
      if (ok) closeClientModal()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/50 p-4">
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="w-full max-w-lg rounded-2xl border border-border bg-panel p-6 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="client-form-title"
      >
        <h2 id="client-form-title" className="text-heading-sm font-semibold text-primary-text">
          {clientModalMode === 'edit' ? 'Edit client' : 'New client'}
        </h2>
        <div className="mt-4 space-y-3">
          <label className="block text-body-sm">
            <span className="text-muted">Name</span>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-primary-text"
            />
          </label>
          <label className="block text-body-sm">
            <span className="text-muted">Arabic subtitle (optional)</span>
            <input
              value={nameAr}
              onChange={(e) => setNameAr(e.target.value)}
              dir="rtl"
              lang="ar"
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-primary-text"
            />
          </label>
          <label className="block text-body-sm">
            <span className="text-muted">Lifecycle stage</span>
            <select
              value={lifecycleStage}
              onChange={(e) => setLifecycleStage(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-primary-text"
            >
              {LIFECYCLE_STAGES.map((s) => (
                <option key={s} value={s}>
                  {lifecycleLabel(s)}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-body-sm">
            <span className="text-muted">Currency</span>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as 'USD' | 'EGP')}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-primary-text"
            >
              <option value="USD">USD</option>
              <option value="EGP">EGP</option>
            </select>
          </label>
          <label className="block text-body-sm">
            <span className="text-muted">Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-primary-text"
            />
          </label>
          <label className="block text-body-sm">
            <span className="text-muted">Phone</span>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-primary-text"
            />
          </label>
          <label className="block text-body-sm">
            <span className="text-muted">Notes</span>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-primary-text"
            />
          </label>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={closeClientModal} className="rounded-lg px-4 py-2 text-body-sm text-muted hover:bg-surface">
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-accent px-4 py-2 text-body-sm font-medium text-dark hover:opacity-90 disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  )
}
