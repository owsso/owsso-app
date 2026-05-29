import { useEffect, useState, useCallback } from 'react'
import { loadTrackerFromWorkspace } from '../store'
import { parseProjectDisplayName } from '../../common/projectDisplay'
import { PROJECT_KIND_META, type ProjectKind } from '../projectKind'
import { X, Briefcase, User, Terminal, FolderKanban, FolderOpen } from 'lucide-react'

type ProjectEntry = {
  id: string
  name: string
  path: string
  category: string
  hasRoadmap: boolean
  hasTracker: boolean
  kindTags: ProjectKind[]
}

interface ProjectOverlayProps {
  projects: ProjectEntry[]
  currentPath: string
  onClose: () => void
}

const CATEGORY_ORDER = ['client', 'personal', 'test', 'other'] as const

function formatCategoryLabel(category: string): string {
  if (!category || category === 'other') return 'Other'
  return category.charAt(0).toUpperCase() + category.slice(1)
}

function sortCategories(categories: string[]): string[] {
  return [...categories].sort((a, b) => {
    const ai = CATEGORY_ORDER.indexOf(a as (typeof CATEGORY_ORDER)[number])
    const bi = CATEGORY_ORDER.indexOf(b as (typeof CATEGORY_ORDER)[number])
    const aRank = ai === -1 ? CATEGORY_ORDER.length : ai
    const bRank = bi === -1 ? CATEGORY_ORDER.length : bi
    return aRank - bRank
  })
}

export function ProjectOverlay({ projects, currentPath, onClose }: ProjectOverlayProps) {
  const [switching, setSwitching] = useState<string | null>(null)

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  const handleSwitch = useCallback(async (path: string) => {
    if (path === currentPath) {
      onClose()
      return
    }
    setSwitching(path)
    try {
      await window.api.owsso.switchProject(path)
      await loadTrackerFromWorkspace()
      onClose()
    } catch (err) {
      console.error(err)
    } finally {
      setSwitching(null)
    }
  }, [currentPath, onClose])

  const grouped = projects.reduce<Record<string, ProjectEntry[]>>((acc, p) => {
    const cat = p.category || 'other'
    if (!acc[cat]) acc[cat] = []
    acc[cat].push(p)
    return acc
  }, {})

  const categories = sortCategories(Object.keys(grouped))

  const categoryIcons: Record<string, React.ReactNode> = {
    client: <Briefcase size={13} strokeWidth={2} className="text-accent" />,
    personal: <User size={13} strokeWidth={2} className="text-accent" />,
    test: <Terminal size={13} strokeWidth={2} className="text-accent" />,
    other: <FolderKanban size={13} strokeWidth={2} className="text-accent" />,
  }

  return (
    <div
      className="project-overlay-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="project-overlay-sheet"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="projects-title"
        style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
      >
        <header className="projects-header">
          <div className="flex items-start gap-3 min-w-0">
            <div className="projects-header-icon">
              <FolderKanban size={18} strokeWidth={2} />
            </div>
            <div className="min-w-0">
              <h2 id="projects-title" className="projects-title">Projects</h2>
              <p className="projects-subtitle">Switch between your Owsso OS workspaces</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="settings-close-btn"
            aria-label="Close project picker"
          >
            <X size={16} strokeWidth={2} />
          </button>
        </header>

        <div className="projects-body">
          {categories.map((cat, sectionIndex) => (
            <section
              key={cat}
              className={`projects-category${sectionIndex > 0 ? ' projects-category--separated' : ''}`}
            >
              <div className="projects-category-header">
                <div className="projects-category-label">
                  <span className="projects-category-icon">{categoryIcons[cat] || categoryIcons.other}</span>
                  <span className="projects-category-name">{formatCategoryLabel(cat)}</span>
                  <span className="projects-category-count">{grouped[cat].length}</span>
                </div>
              </div>

              <div className="projects-grid">
                {grouped[cat].map((project) => {
                  const isCurrent = project.path === currentPath
                  const isSwitching = switching === project.path
                  const { primary, secondary } = parseProjectDisplayName(project.name)

                  let cardClass = 'projects-card'
                  if (isCurrent) cardClass += ' projects-card--active'
                  if (isSwitching) cardClass += ' projects-card--loading'

                  const capabilities: string[] = []
                  if (project.hasRoadmap) capabilities.push('Roadmap')
                  if (project.hasTracker) capabilities.push('Tracker')

                  return (
                    <button
                      key={project.id}
                      type="button"
                      onClick={() => handleSwitch(project.path)}
                      disabled={isSwitching}
                      className={cardClass}
                    >
                      <div className="projects-card-top">
                        <div className="projects-card-heading">
                          <div className="projects-card-title-row">
                            <FolderOpen size={15} strokeWidth={2} className="projects-card-icon" />
                            <div className="projects-card-names min-w-0">
                              <span className="projects-card-title">{primary}</span>
                              {secondary && (
                                <span className="projects-card-subtitle">{secondary}</span>
                              )}
                            </div>
                          </div>

                          {project.kindTags.length > 0 && (
                            <div className="projects-card-tags">
                              {project.kindTags.map((kind) => {
                                const meta = PROJECT_KIND_META[kind]
                                return (
                                  <span
                                    key={kind}
                                    className="projects-kind-tag"
                                    style={{
                                      color: meta.color,
                                      backgroundColor: `${meta.color}14`,
                                      borderColor: `${meta.color}28`,
                                    }}
                                    title={meta.description}
                                  >
                                    {meta.label}
                                  </span>
                                )
                              })}
                            </div>
                          )}
                        </div>

                        {isCurrent && (
                          <span className="projects-active-badge">
                            <span className="projects-active-dot" />
                            Active
                          </span>
                        )}
                      </div>

                      <div className="projects-card-meta">
                        {capabilities.length > 0 ? (
                          capabilities.map((cap, i) => (
                            <span key={cap} className="flex items-center gap-1">
                              {i > 0 && <span className="projects-capability-sep">·</span>}
                              <span className="projects-capability projects-capability--ready">{cap}</span>
                            </span>
                          ))
                        ) : (
                          <span className="projects-capability">Empty workspace</span>
                        )}
                      </div>

                      {isSwitching && (
                        <div className="projects-card-loading">Switching…</div>
                      )}
                    </button>
                  )
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
