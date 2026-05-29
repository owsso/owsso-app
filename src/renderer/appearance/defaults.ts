/** Canonical appearance defaults — Meadow palette. Single source for CSS fallbacks. */

import { buildCanonicalAgentColorDefaults } from './agentColors'

export type ThemeMode = 'dark' | 'light'

const SHARED_BASE = {
  '--color-on-track': '#4A6D47',
  '--color-behind': '#A65E4E',
  '--palette-hero': '#4A6D47',
  '--palette-terracotta': '#A65E4E',
  '--palette-terracotta-light': '#C6835D',
  '--palette-rose': '#D3619B',
  '--palette-lavender': '#A087C1',
  '--palette-sage-muted': '#A8ACA0',
  '--palette-olive': '#4A4D48',
  '--color-storefront': '#4A6D47',
  '--color-product-ops': '#C6835D',
  '--color-commerce-intel': '#4A6D47',
  '--color-distribution': '#A8ACA0',
  '--domain-foundation': '#4A6D47',
  '--domain-product-engines': '#4A6D47',
  '--domain-merchant-facing': '#4A6D47',
  '--domain-ship-operate': '#C6835D',
  '--kanban-todo': '#A8ACA0',
  '--kanban-in-progress': '#4A6D47',
  '--kanban-review': '#C6835D',
  '--kanban-done': '#4A6D47',
  '--kanban-blocked': '#A65E4E',
  '--exec-agent': '#A65E4E',
  '--exec-pair': '#4A6D47',
  '--exec-human': '#4A6D47',
  '--audit-pass': '#4A6D47',
  '--audit-fail': '#A65E4E',
  '--tag-step': '#A087C1',
  '--tag-parallel': '#C6835D',
  '--tag-agent-target': '#C6835D',
  '--tag-bg-opacity': '0.15',
  '--phase-prep': '#2C2F2A',
  '--phase-foundation': '#4A6D47',
  '--phase-backend': '#4A6D47',
  '--phase-frontend': '#4A6D47',
  '--phase-ux': '#A087C1',
  '--phase-quality': '#C6835D',
  '--phase-launch': '#C6835D',
  '--phase-post-launch': '#4A6D47',
  '--marker-purge': '#4A6D47',
  '--marker-backend-done': '#4A6D47',
  '--marker-quality-gate': '#C6835D',
  '--marker-app-store': '#C6835D',
  '--audit-ring-pass': '#4A6D47',
  '--audit-ring-pass-with-notes': '#C6835D',
  '--audit-ring-fail': '#A65E4E',
  '--agent-tag-write': '#4A6D47',
  '--agent-tag-checklist': '#A087C1',
  '--agent-tag-commit': '#C6835D',
  '--agent-tag-schedule': '#A8ACA0',
  '--agent-tag-alert': '#A65E4E',
  '--agent-tag-note': '#A8ACA0',
  '--agent-stat-completed': '#4A6D47',
  '--agent-stat-in-progress': '#A087C1',
  '--agent-stat-blocked': '#A65E4E',
  '--agent-default': '#A8ACA0',
  '--qa-pass': '#4A6D47',
  '--qa-fail': '#A65E4E',
  '--qa-untested': '#A8ACA0',
  '--severity-critical': '#A65E4E',
  '--severity-major': '#C6835D',
  '--severity-minor': '#A8ACA0',
  '--progress-default': '#4A6D47',
  '--progress-critical': '#A65E4E',
}

export const APPEARANCE_DEFAULTS = {
  dark: {
    '--theme-dark': '#161714',
    '--theme-surface': '#2C2F2A',
    '--theme-panel': '#222522',
    '--theme-border': '#4A4D48',
    '--theme-muted': '#A8ACA0',
    '--theme-primary-text': '#F5F6F2',
    '--theme-accent': '#4A6D47',
    '--theme-accent-light': '#6E876C',
    '--theme-scrollbar-thumb': 'rgba(228, 230, 223, 0.12)',
    '--theme-scrollbar-thumb-hover': 'rgba(228, 230, 223, 0.22)',
    '--theme-selection': 'rgba(74, 109, 71, 0.35)',
    '--theme-progress-track': 'rgba(245, 246, 242, 0.1)',
  },
  light: {
    '--theme-dark': '#F5F6F2',
    '--theme-surface': '#E4E6DF',
    '--theme-panel': '#EDEEE8',
    '--theme-border': 'rgba(74, 77, 72, 0.16)',
    '--theme-muted': '#867461',
    '--theme-primary-text': '#2C2F2A',
    '--theme-accent': '#4A6D47',
    '--theme-accent-light': '#6E876C',
    '--theme-scrollbar-thumb': 'rgba(74, 77, 72, 0.14)',
    '--theme-scrollbar-thumb-hover': 'rgba(74, 77, 72, 0.24)',
    '--theme-selection': 'rgba(74, 109, 71, 0.22)',
    '--theme-progress-track': 'rgba(74, 77, 72, 0.08)',
  },
  shared: {
    ...SHARED_BASE,
    ...buildCanonicalAgentColorDefaults(),
  },
  typography: {
    '--font-sans': "'Inter', ui-sans-serif, system-ui, sans-serif",
    '--font-mono': "'JetBrains Mono', ui-monospace, monospace",
    '--text-caption': '11px',
    '--text-tag': '11px',
    '--text-label': '12px',
    '--text-body-sm': '12px',
    '--text-body': '14px',
    '--text-body-lg': '14px',
    '--text-heading-sm': '16px',
    '--text-heading': '24px',
  },
}

export type AppearanceScope = 'dark' | 'light' | 'shared' | 'typography'

export type AppearanceOverrides = {
  dark: Record<string, string>
  light: Record<string, string>
  shared: Record<string, string>
  typography: Record<string, string>
}

export const EMPTY_OVERRIDES: AppearanceOverrides = {
  dark: {},
  light: {},
  shared: {},
  typography: {},
}

export function getDefaultForToken(scope: AppearanceScope, key: string): string | undefined {
  const bucket = APPEARANCE_DEFAULTS[scope] as Record<string, string>
  return bucket[key]
}

export function getAllDefaultTokens(): Array<{ scope: AppearanceScope; key: string; value: string }> {
  const result: Array<{ scope: AppearanceScope; key: string; value: string }> = []
  for (const scope of ['dark', 'light', 'shared', 'typography'] as AppearanceScope[]) {
    for (const [key, value] of Object.entries(APPEARANCE_DEFAULTS[scope])) {
      result.push({ scope, key, value })
    }
  }
  return result
}

/** Extended domain map keys → CSS var or derived from primary domain tokens. */
export const DOMAIN_KEY_MAP: Record<string, string> = {
  foundation: '--domain-foundation',
  product_engines: '--domain-product-engines',
  merchant_facing: '--domain-merchant-facing',
  ship_and_operate: '--domain-ship-operate',
  backend: '--domain-foundation',
  data: '--domain-foundation',
  schema: '--domain-foundation',
  compliance: '--domain-ship-operate',
  ops: '--domain-foundation',
  observability: '--domain-foundation',
  product_ops: '--domain-product-engines',
  autopilot: '--domain-product-engines',
  attribution: '--palette-lavender',
  scoring: '--domain-product-engines',
  llm_scoring: '--domain-product-engines',
  frontend: '--domain-merchant-facing',
  quality: '--palette-terracotta',
  launch: '--domain-ship-operate',
  launch_gtm: '--domain-ship-operate',
  testing: '--palette-sage-muted',
  performance: '--palette-lavender',
  shopify_review: '--palette-terracotta',
  review_ui: '--palette-lavender',
  review_ux: '--palette-lavender',
  review_backend: '--palette-terracotta-light',
}
