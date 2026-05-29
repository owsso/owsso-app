import type { StateCreator } from 'zustand'
import { type AppState, type Theme } from './types'
import { applyAppearance } from '../appearance/apply'
import { type AppearanceOverrides, type AppearanceScope } from '../appearance/defaults'
import { APPEARANCE_SCHEMA } from '../appearance/schema'

const APPEARANCE_STORAGE_KEY = 'owsso-os-appearance'

function getInitialTheme(): Theme {
  try {
    const stored = localStorage.getItem('owsso-os-theme')
    if (stored === 'light' || stored === 'dark') return stored
  } catch {
    /* ignore */
  }
  if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: light)').matches) {
    return 'light'
  }
  return 'dark'
}

function getInitialAppearance(): AppearanceOverrides {
  try {
    const stored = localStorage.getItem(APPEARANCE_STORAGE_KEY)
    let parsed: Partial<AppearanceOverrides> = {}
    if (stored) {
      parsed = JSON.parse(stored) as Partial<AppearanceOverrides>
    }
    const overrides: AppearanceOverrides = {
      dark: parsed.dark ?? {},
      light: parsed.light ?? {},
      shared: parsed.shared ?? {},
      typography: parsed.typography ?? {},
    }

    // Force readability migration: if light theme's muted color is missing or too faint, update it to #867461
    const lightMuted = overrides.light['--theme-muted']
    if (!lightMuted || lightMuted === '#c2c3c1' || lightMuted === '#A8ACA0' || lightMuted === '#60635C') {
      overrides.light['--theme-muted'] = '#867461'
      persistAppearance(overrides)
    }

    return overrides
  } catch {
    return { dark: {}, light: { '--theme-muted': '#867461' }, shared: {}, typography: {} }
  }
}

function persistAppearance(overrides: AppearanceOverrides): void {
  try {
    localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(overrides))
  } catch {
    /* ignore */
  }
}

export const createAppearanceSlice: StateCreator<
  AppState,
  [],
  [],
  Pick<
    AppState,
    | 'theme'
    | 'appearanceOverrides'
    | 'appearancePanelOpen'
    | 'projectOverlayOpen'
    | 'taskDetailOverlayOpen'
    | 'toggleTheme'
    | 'setAppearanceToken'
    | 'resetAppearanceToken'
    | 'resetAppearanceGroup'
    | 'resetAppearanceAll'
    | 'importAppearance'
    | 'exportAppearance'
    | 'setAppearancePanelOpen'
    | 'setProjectOverlayOpen'
    | 'setTaskDetailOverlayOpen'
  >
> = (set, get) => ({
  theme: getInitialTheme(),
  appearanceOverrides: getInitialAppearance(),
  appearancePanelOpen: false,
  projectOverlayOpen: false,
  taskDetailOverlayOpen: false,

  toggleTheme: () => {
    const next = get().theme === 'dark' ? 'light' : 'dark'
    try {
      localStorage.setItem('owsso-os-theme', next)
    } catch {
      /* ignore */
    }
    set({ theme: next })
    applyAppearance(next, get().appearanceOverrides)
  },

  setAppearanceToken: (scope, key, value) => {
    const overrides: AppearanceOverrides = {
      ...get().appearanceOverrides,
      [scope]: { ...get().appearanceOverrides[scope], [key]: value },
    }
    persistAppearance(overrides)
    set({ appearanceOverrides: overrides })
    applyAppearance(get().theme, overrides)
  },

  resetAppearanceToken: (scope, key) => {
    const bucket = { ...get().appearanceOverrides[scope] }
    delete bucket[key]
    const overrides: AppearanceOverrides = {
      ...get().appearanceOverrides,
      [scope]: bucket,
    }
    persistAppearance(overrides)
    set({ appearanceOverrides: overrides })
    applyAppearance(get().theme, overrides)
  },

  resetAppearanceGroup: (group) => {
    const theme = get().theme
    const next: AppearanceOverrides = {
      dark: { ...get().appearanceOverrides.dark },
      light: { ...get().appearanceOverrides.light },
      shared: { ...get().appearanceOverrides.shared },
      typography: { ...get().appearanceOverrides.typography },
    }
    for (const token of APPEARANCE_SCHEMA) {
      if (token.group !== group) continue
      if (token.scope === 'dark' || token.scope === 'light') {
        if (token.scope === theme) delete next[token.scope][token.key]
      } else {
        delete next[token.scope][token.key]
      }
    }
    persistAppearance(next)
    set({ appearanceOverrides: next })
    applyAppearance(theme, next)
  },

  resetAppearanceAll: () => {
    const empty = { dark: {}, light: {}, shared: {}, typography: {} }
    persistAppearance(empty)
    set({ appearanceOverrides: empty })
    applyAppearance(get().theme, empty)
  },

  importAppearance: (json) => {
    const overrides: AppearanceOverrides = {
      dark: json.dark ?? {},
      light: json.light ?? {},
      shared: json.shared ?? {},
      typography: json.typography ?? {},
    }
    persistAppearance(overrides)
    set({ appearanceOverrides: overrides })
    applyAppearance(get().theme, overrides)
  },

  exportAppearance: () => get().appearanceOverrides,

  setAppearancePanelOpen: (open) => set({ appearancePanelOpen: open }),
  setProjectOverlayOpen: (open) => set({ projectOverlayOpen: open }),
  setTaskDetailOverlayOpen: (open) => set({ taskDetailOverlayOpen: open }),
})
