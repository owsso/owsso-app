import { useState } from 'react'
import { useStore } from '../../store'

export function ProjectFormModal() {
  const { projectModalOpen, projectModalClientId, closeProjectModal, createProject } = useStore()
  const [name, setName] = useState('')
  const [driveFolder, setDriveFolder] = useState('')
  const [serviceType, setServiceType] = useState('')
  const [status, setStatus] = useState('lead')
  const [saving, setSaving] = useState(false)

  if (!projectModalOpen || !projectModalClientId) return null

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      const ok = await createProject({
        name,
        client_id: projectModalClientId,
        drive_folder: driveFolder || null,
        tracker_path: driveFolder ? `${driveFolder}/owsso-tracker.json` : null,
        service_type: serviceType || null,
        status,
      })
      if (ok) {
        setName('')
        setDriveFolder('')
        setServiceType('')
        setStatus('lead')
        closeProjectModal()
      }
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
        aria-labelledby="project-form-title"
      >
        <h2 id="project-form-title" className="text-heading-sm font-semibold text-primary-text">
          New project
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
            <span className="text-muted">Drive folder (relative to projects root)</span>
            <input
              value={driveFolder}
              onChange={(e) => setDriveFolder(e.target.value)}
              placeholder="Client/260601-Acme-Rebrand"
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 font-mono text-primary-text"
            />
          </label>
          <label className="block text-body-sm">
            <span className="text-muted">Service type</span>
            <input
              value={serviceType}
              onChange={(e) => setServiceType(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-primary-text"
            />
          </label>
          <label className="block text-body-sm">
            <span className="text-muted">Status</span>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-primary-text"
            >
              <option value="lead">Lead</option>
              <option value="active">Active</option>
              <option value="paused">Paused</option>
              <option value="done">Done</option>
            </select>
          </label>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={closeProjectModal} className="rounded-lg px-4 py-2 text-body-sm text-muted hover:bg-surface">
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-accent px-4 py-2 text-body-sm font-medium text-dark hover:opacity-90 disabled:opacity-50"
          >
            {saving ? 'Creating…' : 'Create project'}
          </button>
        </div>
      </form>
    </div>
  )
}
