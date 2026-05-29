import { useMemo, useRef, useEffect } from 'react'
import {
  Home,
  Briefcase,
  Hexagon,
  LayoutGrid,
  Zap,
  CalendarDays,
  Sun,
  Moon,
  Settings,
} from 'lucide-react'
import { useStore } from '../store'
import type { TabId } from '../store'

type TabDef = { id: TabId; icon: typeof Home; label: string; shortcut: string }

const NAV_TABS: TabDef[] = [
  { id: 'home', icon: Home, label: 'Home', shortcut: '⌘0' },
  { id: 'business', icon: Briefcase, label: 'Business', shortcut: '⌘1' },
  { id: 'swim-lane', icon: Hexagon, label: 'Swim Lane', shortcut: '⌘2' },
  { id: 'task-board', icon: LayoutGrid, label: 'Task Board', shortcut: '⌘3' },
  { id: 'agent-hub', icon: Zap, label: 'Agent Hub', shortcut: '⌘4' },
  { id: 'calendar', icon: CalendarDays, label: 'Calendar', shortcut: '⌘5' },
]

function LocalThemeToggle() {
  const theme = useStore((s) => s.theme)
  const toggleTheme = useStore((s) => s.toggleTheme)

  return (
    <button
      onClick={toggleTheme}
      className="flex items-center justify-center w-9 h-9 rounded-lg transition-all duration-150 text-primary-text/60 hover:text-primary-text hover:bg-surface/60"
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
      style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
    >
      {theme === 'dark' ? <Sun size={18} strokeWidth={2} /> : <Moon size={18} strokeWidth={2} />}
    </button>
  )
}

function LocalSettingsButton() {
  const setActiveTab = useStore((s) => s.setActiveTab)

  return (
    <button
      onClick={() => setActiveTab('settings')}
      className="flex items-center justify-center w-9 h-9 rounded-lg transition-all duration-150 text-primary-text/60 hover:text-primary-text hover:bg-surface/60"
      title="Settings (⌘,)"
      aria-label="Open settings"
      style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
    >
      <Settings size={18} strokeWidth={2} />
    </button>
  )
}

export function SideNav() {
  const { activeTab, setActiveTab } = useStore()
  const tracker = useStore((s) => s.tracker)
  const navRef = useRef<HTMLElement>(null)

  const hasRecentActivity = useMemo(() => {
    const thirtyMinAgo = Date.now() - 30 * 60 * 1000
    return (tracker?.agent_log ?? []).some(
      (entry) => new Date(entry.timestamp).getTime() > thirtyMinAgo
    )
  }, [tracker?.agent_log])

  useEffect(() => {
    const nav = navRef.current
    if (!nav) return

    function onKeyDown(e: KeyboardEvent) {
      if (!nav?.contains(document.activeElement)) return
      const buttons = Array.from(nav.querySelectorAll<HTMLButtonElement>('button[data-nav-tab]'))
      const idx = buttons.findIndex((b) => b === document.activeElement)
      if (idx < 0) return

      if (e.key === 'ArrowDown') {
        e.preventDefault()
        buttons[(idx + 1) % buttons.length]?.focus()
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        buttons[(idx - 1 + buttons.length) % buttons.length]?.focus()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <nav
      ref={navRef}
      className="flex-shrink-0 w-12 border-r border-border bg-dark flex flex-col items-center py-3 gap-1"
      aria-label="Primary navigation"
      style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
    >
      <ul className="flex flex-col items-center gap-1 w-full">
        {NAV_TABS.map((tab) => {
          const isActive = activeTab === tab.id
          const showActivityDot = tab.id === 'agent-hub' && hasRecentActivity
          const Icon = tab.icon
          return (
            <li key={tab.id} className="w-full flex justify-center">
              <button
                data-nav-tab
                onClick={() => setActiveTab(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                title={`${tab.label} (${tab.shortcut})`}
                className={`
                  relative flex items-center justify-center w-9 h-9 rounded-lg transition-all duration-150
                  ${isActive
                    ? 'bg-accent/15 text-accent'
                    : 'text-primary-text/60 hover:text-primary-text hover:bg-surface/60'
                  }
                `}
              >
                {isActive && (
                  <span className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-r bg-accent" />
                )}
                <Icon size={18} strokeWidth={2} aria-hidden />
                <span className="sr-only">{tab.label}</span>
                {showActivityDot && (
                  <span
                    role="status"
                    aria-label="Recent agent activity"
                    className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-accent"
                  />
                )}
              </button>
            </li>
          )
        })}
      </ul>

      <div className="flex-1" />

      <div className="border-t border-border pt-2 pb-1 flex flex-col items-center gap-1.5 w-full">
        <LocalThemeToggle />
        <LocalSettingsButton />
      </div>
    </nav>
  )
}
