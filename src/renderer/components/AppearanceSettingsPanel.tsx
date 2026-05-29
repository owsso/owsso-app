import { useCallback, useMemo, useRef, useState, useEffect } from 'react'
import { APPEARANCE_DEFAULTS } from '../appearance/defaults'
import { getEffectiveValue } from '../appearance/apply'
import { APPEARANCE_GROUPS, getSchemaForGroup, type AppearanceTokenDef } from '../appearance/schema'
import type { AppearanceScope } from '../appearance/defaults'
import { useStore, type Theme } from '../store'

function isHexColor(value: string): boolean {
  return /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(value.trim())
}

function toColorInputValue(value: string): string {
  if (isHexColor(value)) return value
  return '#000000'
}

function TokenRow({
  token,
  value,
  onChange,
  onReset,
}: {
  token: AppearanceTokenDef
  value: string
  onChange: (value: string) => void
  onReset: () => void
}) {
  const showColorPicker = token.type === 'color' && isHexColor(value)

  return (
    <div className="settings-token-row">
      <div className="settings-token-main">
        <div className="settings-token-swatch-wrap">
          <div
            className="settings-token-swatch"
            style={{ background: token.type === 'color' ? value : 'var(--theme-surface)' }}
            aria-hidden
          />
          {showColorPicker && (
            <input
              type="color"
              value={toColorInputValue(value)}
              onChange={(e) => onChange(e.target.value)}
              className="settings-token-swatch-input"
              aria-label={`Pick color for ${token.label}`}
            />
          )}
        </div>
        <div className="min-w-0">
          <div className="settings-token-label" title={token.key}>{token.label}</div>
        </div>
      </div>

      <div className="settings-token-controls">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="settings-token-value"
          spellCheck={false}
          aria-label={`Value for ${token.label}`}
        />
        <button type="button" onClick={onReset} className="settings-token-reset" title={`Reset ${token.label}`}>
          Reset
        </button>
      </div>
    </div>
  )
}

function Section({
  title,
  theme,
  tokens,
  overrides,
  open,
  onToggle,
  onSet,
  onResetToken,
  onResetGroup,
}: {
  title: string
  theme: Theme
  tokens: AppearanceTokenDef[]
  overrides: ReturnType<typeof useStore.getState>['appearanceOverrides']
  open: boolean
  onToggle: () => void
  onSet: (scope: AppearanceScope, key: string, value: string) => void
  onResetToken: (scope: AppearanceScope, key: string) => void
  onResetGroup: (group: string) => void
}) {
  if (tokens.length === 0) return null

  return (
    <section className={`settings-section ${open ? 'settings-section--open' : ''}`}>
      <div className="settings-section-trigger">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="settings-section-trigger-left flex-1 min-w-0"
        >
          <span className="settings-section-title">{title}</span>
          <span className="settings-section-count">{tokens.length}</span>
        </button>
        <div className="settings-section-trigger-right">
          {open && (
            <button
              type="button"
              onClick={() => onResetGroup(title)}
              className="settings-section-reset-inline"
            >
              Reset section
            </button>
          )}
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={open}
            aria-label={open ? `Collapse ${title}` : `Expand ${title}`}
            className="settings-section-chevron"
          >
            {open ? '−' : '+'}
          </button>
        </div>
      </div>
      {open && (
        <div className="settings-section-body">
          <div className="settings-token-list">
            {tokens.map((token) => {
              const value = getEffectiveValue(token.scope, token.key, theme, overrides)
              return (
                <TokenRow
                  key={`${token.scope}-${token.key}`}
                  token={token}
                  value={value}
                  onChange={(v) => onSet(token.scope, token.key, v)}
                  onReset={() => onResetToken(token.scope, token.key)}
                />
              )
            })}
          </div>
        </div>
      )}
    </section>
  )
}

export function AppearanceSettingsPanel({ embedded = false }: { embedded?: boolean }) {
  const theme = useStore((s) => s.theme)
  const overrides = useStore((s) => s.appearanceOverrides)
  const toggleTheme = useStore((s) => s.toggleTheme)
  const setAppearancePanelOpen = useStore((s) => s.setAppearancePanelOpen)
  const setAppearanceToken = useStore((s) => s.setAppearanceToken)
  const resetAppearanceToken = useStore((s) => s.resetAppearanceToken)
  const resetAppearanceGroup = useStore((s) => s.resetAppearanceGroup)
  const resetAppearanceAll = useStore((s) => s.resetAppearanceAll)
  const importAppearance = useStore((s) => s.importAppearance)
  const exportAppearance = useStore((s) => s.exportAppearance)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [activeSection, setActiveSection] = useState<'appearance' | 'shortcuts'>('appearance')
  const [openGroup, setOpenGroup] = useState<string | null>(APPEARANCE_GROUPS[0] ?? null)

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setAppearancePanelOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [setAppearancePanelOpen])

  const sections = useMemo(
    () =>
      APPEARANCE_GROUPS.map((group) => ({
        group,
        tokens: getSchemaForGroup(group, theme),
      })),
    [theme],
  )

  const handleExport = useCallback(() => {
    const data = exportAppearance()
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'owsso-appearance.json'
    a.click()
    URL.revokeObjectURL(url)
  }, [exportAppearance])

  const handleImportFile = useCallback(
    (file: File) => {
      const reader = new FileReader()
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result)) as typeof overrides
          importAppearance(parsed)
        } catch {
          window.alert('Invalid appearance JSON file.')
        }
      }
      reader.readAsText(file)
    },
    [importAppearance],
  )

  const shortcutsList = [
    { keys: ['Ctrl', ','], desc: 'Open settings' },
    { keys: ['Ctrl', '0'], desc: 'Home' },
    { keys: ['Ctrl', '1'], desc: 'Business' },
    { keys: ['Ctrl', '2'], desc: 'Swim Lane' },
    { keys: ['Ctrl', '3'], desc: 'Task Board' },
    { keys: ['Ctrl', '4'], desc: 'Agent Hub' },
    { keys: ['Ctrl', '5'], desc: 'Calendar' },
    { keys: ['Ctrl', '='], desc: 'Zoom in' },
    { keys: ['Ctrl', '-'], desc: 'Zoom out' },
    { keys: ['Esc'], desc: 'Close overlay' },
  ]

  const sheet = (
    <div
      className={embedded ? 'appearance-panel-embedded w-full max-w-3xl' : 'appearance-panel-sheet'}
      onClick={(e) => e.stopPropagation()}
      role={embedded ? 'region' : 'dialog'}
      aria-modal={embedded ? undefined : true}
      aria-labelledby="appearance-title"
      style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
    >
        {embedded ? (
          <div className="settings-header">
            <div>
              <h2 id="appearance-title" className="settings-title">
                Colors & tokens
              </h2>
              <p className="settings-subtitle">Customize your Owsso OS workspace</p>
            </div>
          </div>
        ) : (
        <header className="settings-header">
          <div>
            <h2 id="appearance-title" className="settings-title">
              Settings
            </h2>
            <p className="settings-subtitle">Customize your Owsso OS workspace</p>
          </div>
            <button
              type="button"
              onClick={() => setAppearancePanelOpen(false)}
              className="settings-close-btn"
              aria-label="Close settings"
            >
              ✕
            </button>
        </header>
        )}

        <div className="settings-tabs" role="tablist" aria-label="Settings sections">
          <button
            type="button"
            role="tab"
            aria-selected={activeSection === 'appearance'}
            onClick={() => setActiveSection('appearance')}
            className={`settings-tab ${activeSection === 'appearance' ? 'settings-tab--active' : ''}`}
          >
            Appearance
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeSection === 'shortcuts'}
            onClick={() => setActiveSection('shortcuts')}
            className={`settings-tab ${activeSection === 'shortcuts' ? 'settings-tab--active' : ''}`}
          >
            Shortcuts
          </button>
        </div>

        {activeSection === 'appearance' ? (
          <>
            <div className="settings-content settings-content--appearance">
              <div className="settings-appearance-toolbar">
                <p className="settings-appearance-hint">
                  Expand one section at a time. Tap a swatch to pick a color.
                </p>
                <button type="button" onClick={toggleTheme} className="settings-theme-toggle">
                  <span className="settings-theme-toggle-dot" aria-hidden />
                  {theme === 'dark' ? 'Light mode' : 'Dark mode'}
                </button>
              </div>

              {sections.map(({ group, tokens }) => (
                <Section
                  key={group}
                  title={group}
                  theme={theme}
                  tokens={tokens}
                  overrides={overrides}
                  open={openGroup === group}
                  onToggle={() => setOpenGroup((current) => (current === group ? null : group))}
                  onSet={setAppearanceToken}
                  onResetToken={resetAppearanceToken}
                  onResetGroup={resetAppearanceGroup}
                />
              ))}
            </div>

            {embedded ? (
              <div className="settings-footer">
                <button type="button" onClick={resetAppearanceAll} className="settings-footer-btn settings-footer-btn--danger">
                  Reset all
                </button>
                <button type="button" onClick={handleExport} className="settings-footer-btn">
                  Export
                </button>
                <button type="button" onClick={() => fileInputRef.current?.click()} className="settings-footer-btn">
                  Import
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  className="sr-only"
                  aria-label="Import appearance JSON"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) handleImportFile(file)
                    e.target.value = ''
                  }}
                />
                <div className="settings-footer-meta">
                  {Object.keys(APPEARANCE_DEFAULTS.shared).length + Object.keys(APPEARANCE_DEFAULTS.typography).length}+ tokens
                </div>
              </div>
            ) : (
            <footer className="settings-footer">
              <button type="button" onClick={resetAppearanceAll} className="settings-footer-btn settings-footer-btn--danger">
                Reset all
              </button>
              <button type="button" onClick={handleExport} className="settings-footer-btn">
                Export
              </button>
              <button type="button" onClick={() => fileInputRef.current?.click()} className="settings-footer-btn">
                Import
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="sr-only"
                aria-label="Import appearance JSON"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) handleImportFile(file)
                  e.target.value = ''
                }}
              />
              <div className="settings-footer-meta">
                {Object.keys(APPEARANCE_DEFAULTS.shared).length + Object.keys(APPEARANCE_DEFAULTS.typography).length}+ tokens
              </div>
            </footer>
            )}
          </>
        ) : (
          <div className="settings-content">
            <div className="settings-shortcuts-intro">
              <h3 className="settings-shortcuts-title">Keyboard shortcuts</h3>
              <p className="settings-shortcuts-desc">
                Quick commands to navigate and control the workspace.
              </p>
            </div>
            <div>
              {shortcutsList.map((s, idx) => (
                <div key={idx} className="settings-shortcut-row">
                  <span className="settings-shortcut-desc">{s.desc}</span>
                  <div className="settings-shortcut-keys">
                    {s.keys.map((k, ki) => (
                      <span key={ki} className="flex items-center gap-1">
                        {ki > 0 && <span className="settings-kbd-plus">+</span>}
                        <kbd className="settings-kbd">{k}</kbd>
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
    </div>
  )

  if (embedded) return sheet

  return (
    <div
      className="appearance-panel-backdrop fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
      onClick={() => setAppearancePanelOpen(false)}
      role="presentation"
    >
      {sheet}
    </div>
  )
}
