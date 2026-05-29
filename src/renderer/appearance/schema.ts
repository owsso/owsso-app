import type { AppearanceScope } from './defaults'
import { buildCanonicalAgentSchemaEntries } from './agentColors'

export type TokenType = 'color' | 'font' | 'size'

export interface AppearanceTokenDef {
  key: string
  label: string
  group: string
  type: TokenType
  scope: AppearanceScope
}

export const APPEARANCE_GROUPS = [
  'Surfaces',
  'Accent',
  'Status',
  'Palette',
  'Domains',
  'Kanban',
  'Tags',
  'Swim Lane',
  'Agent Hub',
  'Agent Roster',
  'QA',
  'Typography',
] as const

export type AppearanceGroup = (typeof APPEARANCE_GROUPS)[number]

export const APPEARANCE_SCHEMA: AppearanceTokenDef[] = [
  // Surfaces — dark
  { key: '--theme-dark', label: 'Background', group: 'Surfaces', type: 'color', scope: 'dark' },
  { key: '--theme-surface', label: 'Surface', group: 'Surfaces', type: 'color', scope: 'dark' },
  { key: '--theme-panel', label: 'Panel', group: 'Surfaces', type: 'color', scope: 'dark' },
  { key: '--theme-border', label: 'Border', group: 'Surfaces', type: 'color', scope: 'dark' },
  { key: '--theme-muted', label: 'Muted text', group: 'Surfaces', type: 'color', scope: 'dark' },
  { key: '--theme-primary-text', label: 'Primary text', group: 'Surfaces', type: 'color', scope: 'dark' },
  { key: '--theme-scrollbar-thumb', label: 'Scrollbar', group: 'Surfaces', type: 'color', scope: 'dark' },
  { key: '--theme-scrollbar-thumb-hover', label: 'Scrollbar hover', group: 'Surfaces', type: 'color', scope: 'dark' },
  { key: '--theme-selection', label: 'Selection', group: 'Surfaces', type: 'color', scope: 'dark' },
  { key: '--theme-progress-track', label: 'Progress track', group: 'Surfaces', type: 'color', scope: 'dark' },
  // Surfaces — light
  { key: '--theme-dark', label: 'Background', group: 'Surfaces', type: 'color', scope: 'light' },
  { key: '--theme-surface', label: 'Surface', group: 'Surfaces', type: 'color', scope: 'light' },
  { key: '--theme-panel', label: 'Panel', group: 'Surfaces', type: 'color', scope: 'light' },
  { key: '--theme-border', label: 'Border', group: 'Surfaces', type: 'color', scope: 'light' },
  { key: '--theme-muted', label: 'Muted text', group: 'Surfaces', type: 'color', scope: 'light' },
  { key: '--theme-primary-text', label: 'Primary text', group: 'Surfaces', type: 'color', scope: 'light' },
  { key: '--theme-scrollbar-thumb', label: 'Scrollbar', group: 'Surfaces', type: 'color', scope: 'light' },
  { key: '--theme-scrollbar-thumb-hover', label: 'Scrollbar hover', group: 'Surfaces', type: 'color', scope: 'light' },
  { key: '--theme-selection', label: 'Selection', group: 'Surfaces', type: 'color', scope: 'light' },
  { key: '--theme-progress-track', label: 'Progress track', group: 'Surfaces', type: 'color', scope: 'light' },
  // Accent — both modes
  { key: '--theme-accent', label: 'Accent', group: 'Accent', type: 'color', scope: 'dark' },
  { key: '--theme-accent-light', label: 'Accent light', group: 'Accent', type: 'color', scope: 'dark' },
  { key: '--theme-accent', label: 'Accent', group: 'Accent', type: 'color', scope: 'light' },
  { key: '--theme-accent-light', label: 'Accent light', group: 'Accent', type: 'color', scope: 'light' },
  { key: '--palette-hero', label: 'Hero green', group: 'Accent', type: 'color', scope: 'shared' },
  // Status
  { key: '--color-on-track', label: 'On track', group: 'Status', type: 'color', scope: 'shared' },
  { key: '--color-behind', label: 'Behind', group: 'Status', type: 'color', scope: 'shared' },
  { key: '--color-storefront', label: 'Storefront', group: 'Status', type: 'color', scope: 'shared' },
  { key: '--color-product-ops', label: 'Product ops', group: 'Status', type: 'color', scope: 'shared' },
  { key: '--color-commerce-intel', label: 'Commerce intel', group: 'Status', type: 'color', scope: 'shared' },
  { key: '--color-distribution', label: 'Distribution', group: 'Status', type: 'color', scope: 'shared' },
  // Palette
  { key: '--palette-terracotta', label: 'Terracotta', group: 'Palette', type: 'color', scope: 'shared' },
  { key: '--palette-terracotta-light', label: 'Terracotta light', group: 'Palette', type: 'color', scope: 'shared' },
  { key: '--palette-rose', label: 'Rose', group: 'Palette', type: 'color', scope: 'shared' },
  { key: '--palette-lavender', label: 'Lavender', group: 'Palette', type: 'color', scope: 'shared' },
  { key: '--palette-sage-muted', label: 'Sage muted', group: 'Palette', type: 'color', scope: 'shared' },
  { key: '--palette-olive', label: 'Olive', group: 'Palette', type: 'color', scope: 'shared' },
  // Domains
  { key: '--domain-foundation', label: 'Foundation', group: 'Domains', type: 'color', scope: 'shared' },
  { key: '--domain-product-engines', label: 'Product engines', group: 'Domains', type: 'color', scope: 'shared' },
  { key: '--domain-merchant-facing', label: 'Merchant-facing', group: 'Domains', type: 'color', scope: 'shared' },
  { key: '--domain-ship-operate', label: 'Ship & operate', group: 'Domains', type: 'color', scope: 'shared' },
  // Kanban
  { key: '--kanban-todo', label: 'To do', group: 'Kanban', type: 'color', scope: 'shared' },
  { key: '--kanban-in-progress', label: 'In progress', group: 'Kanban', type: 'color', scope: 'shared' },
  { key: '--kanban-review', label: 'Review', group: 'Kanban', type: 'color', scope: 'shared' },
  { key: '--kanban-done', label: 'Done', group: 'Kanban', type: 'color', scope: 'shared' },
  { key: '--kanban-blocked', label: 'Blocked', group: 'Kanban', type: 'color', scope: 'shared' },
  // Tags
  { key: '--exec-agent', label: 'Exec: Agent', group: 'Tags', type: 'color', scope: 'shared' },
  { key: '--exec-pair', label: 'Exec: Pair', group: 'Tags', type: 'color', scope: 'shared' },
  { key: '--exec-human', label: 'Exec: Human', group: 'Tags', type: 'color', scope: 'shared' },
  { key: '--tag-step', label: 'Step tag', group: 'Tags', type: 'color', scope: 'shared' },
  { key: '--tag-parallel', label: 'Parallel tag', group: 'Tags', type: 'color', scope: 'shared' },
  { key: '--tag-agent-target', label: 'Agent target', group: 'Tags', type: 'color', scope: 'shared' },
  { key: '--tag-bg-opacity', label: 'Tag bg opacity', group: 'Tags', type: 'size', scope: 'shared' },
  { key: '--audit-pass', label: 'Audit pass', group: 'Tags', type: 'color', scope: 'shared' },
  { key: '--audit-fail', label: 'Audit fail', group: 'Tags', type: 'color', scope: 'shared' },
  // Swim Lane
  { key: '--phase-prep', label: 'Phase: Prep', group: 'Swim Lane', type: 'color', scope: 'shared' },
  { key: '--phase-foundation', label: 'Phase: Foundation', group: 'Swim Lane', type: 'color', scope: 'shared' },
  { key: '--phase-backend', label: 'Phase: Backend', group: 'Swim Lane', type: 'color', scope: 'shared' },
  { key: '--phase-frontend', label: 'Phase: Frontend', group: 'Swim Lane', type: 'color', scope: 'shared' },
  { key: '--phase-ux', label: 'Phase: UX', group: 'Swim Lane', type: 'color', scope: 'shared' },
  { key: '--phase-quality', label: 'Phase: Quality', group: 'Swim Lane', type: 'color', scope: 'shared' },
  { key: '--phase-launch', label: 'Phase: Launch', group: 'Swim Lane', type: 'color', scope: 'shared' },
  { key: '--phase-post-launch', label: 'Phase: Post-launch', group: 'Swim Lane', type: 'color', scope: 'shared' },
  { key: '--marker-purge', label: 'Marker: Purge', group: 'Swim Lane', type: 'color', scope: 'shared' },
  { key: '--marker-backend-done', label: 'Marker: Backend done', group: 'Swim Lane', type: 'color', scope: 'shared' },
  { key: '--marker-quality-gate', label: 'Marker: Quality gate', group: 'Swim Lane', type: 'color', scope: 'shared' },
  { key: '--marker-app-store', label: 'Marker: App store', group: 'Swim Lane', type: 'color', scope: 'shared' },
  { key: '--audit-ring-pass', label: 'Audit ring: Pass', group: 'Swim Lane', type: 'color', scope: 'shared' },
  { key: '--audit-ring-pass-with-notes', label: 'Audit ring: Pass w/ notes', group: 'Swim Lane', type: 'color', scope: 'shared' },
  { key: '--audit-ring-fail', label: 'Audit ring: Fail', group: 'Swim Lane', type: 'color', scope: 'shared' },
  { key: '--progress-default', label: 'Progress bar', group: 'Swim Lane', type: 'color', scope: 'shared' },
  { key: '--progress-critical', label: 'Progress critical', group: 'Swim Lane', type: 'color', scope: 'shared' },
  // Agent Hub
  { key: '--agent-tag-write', label: 'Tag: Write', group: 'Agent Hub', type: 'color', scope: 'shared' },
  { key: '--agent-tag-checklist', label: 'Tag: Checklist', group: 'Agent Hub', type: 'color', scope: 'shared' },
  { key: '--agent-tag-commit', label: 'Tag: Commit', group: 'Agent Hub', type: 'color', scope: 'shared' },
  { key: '--agent-tag-schedule', label: 'Tag: Schedule', group: 'Agent Hub', type: 'color', scope: 'shared' },
  { key: '--agent-tag-alert', label: 'Tag: Alert', group: 'Agent Hub', type: 'color', scope: 'shared' },
  { key: '--agent-tag-note', label: 'Tag: Note', group: 'Agent Hub', type: 'color', scope: 'shared' },
  { key: '--agent-stat-completed', label: 'Stat: Completed', group: 'Agent Hub', type: 'color', scope: 'shared' },
  { key: '--agent-stat-in-progress', label: 'Stat: In progress', group: 'Agent Hub', type: 'color', scope: 'shared' },
  { key: '--agent-stat-blocked', label: 'Stat: Blocked', group: 'Agent Hub', type: 'color', scope: 'shared' },
  { key: '--agent-default', label: 'Default agent', group: 'Agent Hub', type: 'color', scope: 'shared' },
  // QA
  { key: '--qa-pass', label: 'QA pass', group: 'QA', type: 'color', scope: 'shared' },
  { key: '--qa-fail', label: 'QA fail', group: 'QA', type: 'color', scope: 'shared' },
  { key: '--qa-untested', label: 'QA untested', group: 'QA', type: 'color', scope: 'shared' },
  { key: '--severity-critical', label: 'Severity: Critical', group: 'QA', type: 'color', scope: 'shared' },
  { key: '--severity-major', label: 'Severity: Major', group: 'QA', type: 'color', scope: 'shared' },
  { key: '--severity-minor', label: 'Severity: Minor', group: 'QA', type: 'color', scope: 'shared' },
  // Typography
  { key: '--font-sans', label: 'Sans font', group: 'Typography', type: 'font', scope: 'typography' },
  { key: '--font-mono', label: 'Mono font', group: 'Typography', type: 'font', scope: 'typography' },
  { key: '--text-caption', label: 'Caption', group: 'Typography', type: 'size', scope: 'typography' },
  { key: '--text-tag', label: 'Tag', group: 'Typography', type: 'size', scope: 'typography' },
  { key: '--text-label', label: 'Label', group: 'Typography', type: 'size', scope: 'typography' },
  { key: '--text-body-sm', label: 'Body small', group: 'Typography', type: 'size', scope: 'typography' },
  { key: '--text-body', label: 'Body', group: 'Typography', type: 'size', scope: 'typography' },
  { key: '--text-body-lg', label: 'Body large', group: 'Typography', type: 'size', scope: 'typography' },
  { key: '--text-heading-sm', label: 'Heading small', group: 'Typography', type: 'size', scope: 'typography' },
  { key: '--text-heading', label: 'Heading', group: 'Typography', type: 'size', scope: 'typography' },
  ...buildCanonicalAgentSchemaEntries(),
]

export function getSchemaForGroup(group: AppearanceGroup, theme: 'dark' | 'light'): AppearanceTokenDef[] {
  return APPEARANCE_SCHEMA.filter((token) => {
    if (token.group !== group) return false
    if (token.scope === 'dark' || token.scope === 'light') return token.scope === theme
    return true
  })
}
