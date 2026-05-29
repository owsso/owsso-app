import { useMemo } from 'react'
import { FolderOpen } from 'lucide-react'
import { useStore } from '../../store'

export function ProjectsRootSetupPanel() {
  const { showToast, loadStudioData, studioStatus } = useStore()

  async function chooseFolder() {
    try {
      const result = await window.api.studio.chooseProjectsRoot()
      if (!result.ok) {
        showToast(result.error ?? 'Could not set projects root.', 'error')
        return
      }
      if (result.data?.canceled) return
      if (result.data?.status.valid) {
        showToast('Projects folder updated.', 'success')
        await loadStudioData()
      } else {
        showToast(result.data?.status.reason ?? 'Invalid projects folder.', 'error')
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : String(err), 'error')
    }
  }

  const currentPath = studioStatus?.projectsRoot
  const invalidReason =
    studioStatus && !studioStatus.projectsRootValid
      ? 'Path missing or not found on disk.'
      : null

  return (
    <div
      className="mx-auto max-w-xl rounded-2xl border border-border bg-panel/80 p-8 text-center"
      role="region"
      aria-labelledby="projects-root-setup-title"
    >
      <FolderOpen className="mx-auto mb-4 text-accent" size={32} strokeWidth={1.5} aria-hidden />
      <h2 id="projects-root-setup-title" className="text-heading-sm font-semibold text-primary-text">
        Set your projects root
      </h2>
      <p className="mt-3 text-body-sm leading-relaxed text-muted">
        Home and Business need a valid <code className="font-mono text-accent">OWSSO_PROJECTS_ROOT</code> pointing
        at your Drive <code className="font-mono">03-Projects/</code> folder.
      </p>
      {currentPath && (
        <p className="mt-4 break-all rounded-lg bg-surface/60 px-3 py-2 font-mono text-caption text-muted">
          {currentPath}
        </p>
      )}
      {invalidReason && (
        <p className="mt-2 text-body-sm text-behind" role="status">
          {invalidReason}
        </p>
      )}
      <button
        type="button"
        onClick={() => void chooseFolder()}
        className="mt-6 rounded-lg bg-accent px-4 py-2 text-body-sm font-medium text-dark hover:opacity-90"
      >
        Choose projects folder
      </button>
    </div>
  )
}
