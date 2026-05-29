import { useEffect } from 'react'
import { useStore, initStore, isProjectTab } from './store'
import { applyAppearance } from './appearance/apply'
import { SideNav } from './components/SideNav'
import { StatusBar, StatusBarTime } from './components/StatusBar'
import { OwssoDriveProjectPicker } from './components/OwssoDriveProjectPicker'
import { SplashScreen } from './components/SplashScreen'
import { ViewTransition } from './components/ViewTransition'
import { ToastContainer } from './components/ToastContainer'
import { SwimLaneView } from './views/SwimLaneView'
import { TaskBoard } from './views/TaskBoard'
import { AgentHubView } from './views/AgentHubView'
import { CalendarView } from './views/CalendarView'
import { OnboardingView } from './views/OnboardingView'
import { HomeView } from './views/HomeView'
import { BusinessView } from './views/BusinessView'
import { SettingsView } from './views/SettingsView'
import { SearchPalette } from './components/today/SearchPalette'
import { HelpOverlay } from './components/today/HelpOverlay'
import { RetainerPeriodCelebration } from './components/today/RetainerPeriodCelebration'
import { StudioContextBar } from './components/today/StudioContextBar'
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts'

function ProjectWorkspaceGate({ children }: { children: React.ReactNode }) {
  const tracker = useStore((s) => s.tracker)
  if (!tracker) return <OnboardingView />
  return <>{children}</>
}

export default function App() {
  const {
    loading,
    activeTab,
    theme,
    appearanceOverrides,
    projectOverlayOpen,
    taskDetailOverlayOpen,
    retainerCelebration,
    dismissRetainerCelebration,
  } = useStore()

  useKeyboardShortcuts()

  useEffect(() => {
    initStore().catch((err) => console.error('Failed to initialize store:', err))
  }, [])

  useEffect(() => {
    applyAppearance(theme, appearanceOverrides)
  }, [theme, appearanceOverrides])

  useEffect(() => {
    if (projectOverlayOpen || taskDetailOverlayOpen) {
      window.api?.appearance?.syncWindowBg('#0b0c0a')
    } else {
      const root = document.documentElement
      const bg = root.style.getPropertyValue('--theme-dark').trim()
        || getComputedStyle(root).getPropertyValue('--theme-dark').trim()
      if (bg) window.api?.appearance?.syncWindowBg(bg)
    }
  }, [theme, projectOverlayOpen, taskDetailOverlayOpen])

  useEffect(() => {
    document.getElementById('main-content')?.focus({ preventScroll: true })
  }, [activeTab])

  if (loading) {
    return <SplashScreen />
  }

  const showProjectPicker = isProjectTab(activeTab)

  return (
    <div className="h-screen bg-dark flex flex-col">
      <div
        className="app-titlebar titlebar-grid flex-shrink-0 bg-dark"
        style={{
          WebkitAppRegion: 'drag',
          paddingRight: window.api?.platform === 'win32' ? '150px' : undefined,
        } as React.CSSProperties}
      >
        <div className="titlebar-start">
          {showProjectPicker ? (
            <>
              <OwssoDriveProjectPicker />
              <StudioContextBar />
            </>
          ) : (
            <span className="text-label text-muted px-2">Owsso OS</span>
          )}
        </div>
        <div className="titlebar-center">
          <StatusBarTime />
        </div>
        <div className="titlebar-end">
          <StatusBar />
        </div>
      </div>

      <div className="flex flex-1 min-h-0">
        <SideNav />

        <main className="flex-1 overflow-hidden min-h-0 outline-none" id="main-content" tabIndex={-1}>
          <ViewTransition tab={activeTab}>
            {activeTab === 'home' && <HomeView />}
            {activeTab === 'business' && <BusinessView />}
            {activeTab === 'settings' && <SettingsView />}
            {activeTab === 'swim-lane' && (
              <ProjectWorkspaceGate>
                <SwimLaneView />
              </ProjectWorkspaceGate>
            )}
            {activeTab === 'task-board' && (
              <ProjectWorkspaceGate>
                <TaskBoard />
              </ProjectWorkspaceGate>
            )}
            {activeTab === 'agent-hub' && (
              <ProjectWorkspaceGate>
                <AgentHubView />
              </ProjectWorkspaceGate>
            )}
            {activeTab === 'calendar' && (
              <ProjectWorkspaceGate>
                <CalendarView />
              </ProjectWorkspaceGate>
            )}
          </ViewTransition>
        </main>
      </div>

      <ToastContainer />
      <SearchPalette />
      <HelpOverlay />
      {retainerCelebration ? (
        <RetainerPeriodCelebration
          title={retainerCelebration.title}
          onComplete={() => dismissRetainerCelebration()}
        />
      ) : null}
    </div>
  )
}
