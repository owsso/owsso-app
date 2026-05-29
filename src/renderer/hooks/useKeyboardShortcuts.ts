import { useEffect } from 'react'
import { useStore, type TabId } from '../store'

const TAB_SHORTCUTS: Record<string, TabId> = {
  '0': 'home',
  '1': 'business',
  '2': 'swim-lane',
  '3': 'task-board',
  '4': 'agent-hub',
  '5': 'calendar',
}

export function useKeyboardShortcuts(): void {
  const setActiveTab = useStore((s) => s.setActiveTab)
  const setSearchOpen = useStore((s) => s.setSearchOpen)
  const searchOpen = useStore((s) => s.searchOpen)
  const setHelpOpen = useStore((s) => s.setHelpOpen)
  const helpOpen = useStore((s) => s.helpOpen)
  const engageKillSwitch = useStore((s) => s.engageKillSwitch)

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null
      const inField =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable

      if (event.key === '?' && !event.metaKey && !event.ctrlKey && !inField) {
        event.preventDefault()
        setHelpOpen(!helpOpen)
        return
      }

      const mod = event.metaKey || event.ctrlKey

      if (mod && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearchOpen(!searchOpen)
        return
      }

      if (mod && event.key === '.') {
        event.preventDefault()
        void engageKillSwitch(true)
        return
      }

      if (!mod) return

      const key = event.key.toLowerCase()

      if (key === ',') {
        event.preventDefault()
        setActiveTab('settings')
        return
      }

      if ((key === '=' || key === '+') && !event.shiftKey) {
        event.preventDefault()
        window.api?.zoom?.in()
        return
      }

      if ((key === '-' || key === '_') && !event.shiftKey) {
        event.preventDefault()
        window.api?.zoom?.out()
        return
      }

      if (key === '0' && event.shiftKey) {
        event.preventDefault()
        window.api?.zoom?.reset()
        return
      }

      if (TAB_SHORTCUTS[key]) {
        event.preventDefault()
        setActiveTab(TAB_SHORTCUTS[key])
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    setActiveTab,
    setSearchOpen,
    searchOpen,
    setHelpOpen,
    helpOpen,
    engageKillSwitch,
  ])
}
