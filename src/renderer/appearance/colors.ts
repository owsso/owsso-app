import { APPEARANCE_DEFAULTS, DOMAIN_KEY_MAP } from './defaults'
import {
  adjustHexHsl,
  hexWithAlpha,
  mixHex,
  swimLaneLabelColor,
  swimLaneRowBackground,
  tagBackground,
} from './apply'
import { getCanonicalAgentColor } from './agentColors'
import {
  AUDIT_FAIL_AGENT,
  AUDIT_PASS_AGENT,
  COMPLEXITY_ROSTER_AGENT,
  DOMAIN_ROSTER_AGENT,
  EXEC_MODE_ROSTER_AGENT,
  TAG_PARALLEL_AGENT,
  TAG_STEP_AGENT,
} from './tagRoster'

function fallback(key: string, sharedKey?: string): string {
  const shared = sharedKey ?? key
  if (typeof document !== 'undefined') {
    const val = getComputedStyle(document.documentElement).getPropertyValue(key).trim()
    if (val) return val
  }
  const fromShared = (APPEARANCE_DEFAULTS.shared as Record<string, string>)[shared]
  if (fromShared) return fromShared
  const fromDark = (APPEARANCE_DEFAULTS.dark as Record<string, string>)[key]
  if (fromDark) return fromDark
  return '#888888'
}

export function getColor(key: string): string {
  return fallback(key)
}

export function getHero(): string {
  return getColor('--palette-hero')
}

export function getMeadow() {
  return {
    get 950() { return getColor('--theme-dark') },
    get 800() { return getColor('--theme-surface') },
    get 600() { return getHero() },
    get 400() { return getHero() },
    get 200() { return fallback('--theme-surface') },
    get 50() { return fallback('--theme-primary-text') },
  }
}

export function getWarm() {
  return {
    get terracotta() { return getColor('--palette-terracotta') },
    get terracottaLight() { return getColor('--palette-terracotta-light') },
    get rose() { return getColor('--palette-rose') },
    get lavender() { return getColor('--palette-lavender') },
    get sageMuted() { return getColor('--palette-sage-muted') },
    get olive() { return getColor('--palette-olive') },
    get forest() { return getHero() },
  }
}

export function domainColor(domain: string): string {
  const agentId = DOMAIN_ROSTER_AGENT[domain]
  if (agentId) return getCanonicalAgentColor(agentId)
  const token = DOMAIN_KEY_MAP[domain]
  if (token) return getColor(token)
  return getCanonicalAgentColor('codex')
}

export function kanbanColor(status: string): string {
  const map: Record<string, string> = {
    todo: '--kanban-todo',
    in_progress: '--kanban-in-progress',
    review: '--kanban-review',
    done: '--kanban-done',
    blocked: '--kanban-blocked',
  }
  const key = map[status]
  return key ? getColor(key) : getColor('--palette-sage-muted')
}

export function execModeColor(mode: string): string {
  const agentId = EXEC_MODE_ROSTER_AGENT[mode]
  if (agentId) return getCanonicalAgentColor(agentId)
  return getCanonicalAgentColor('owsso')
}

export function phaseColor(phaseId: string): string {
  const map: Record<string, string> = {
    phase_0_prep: '--phase-prep',
    phase_1_foundation: '--phase-foundation',
    phase_2_backend_core: '--phase-backend',
    phase_3_frontend: '--phase-frontend',
    phase_4_ux_polish: '--phase-ux',
    phase_5_quality: '--phase-quality',
    phase_6_launch: '--phase-launch',
    phase_7_post_launch: '--phase-post-launch',
  }
  const key = map[phaseId]
  return key ? getColor(key) : getHero()
}

export function markerColor(markerKey: string): string {
  const map: Record<string, string> = {
    purge: '--marker-purge',
    backend_done: '--marker-backend-done',
    quality_gate: '--marker-quality-gate',
    app_store: '--marker-app-store',
  }
  const key = map[markerKey]
  return key ? getColor(key) : getHero()
}

export function auditRingColor(verdict: 'pass' | 'pass_with_notes' | 'fail'): string {
  const map = {
    pass: '--audit-ring-pass',
    pass_with_notes: '--audit-ring-pass-with-notes',
    fail: '--audit-ring-fail',
  }
  return getColor(map[verdict])
}

export function agentTagStyle(tag: string): { bg: string; text: string } {
  const map: Record<string, string> = {
    WRITE: '--agent-tag-write',
    CHECKLIST: '--agent-tag-checklist',
    COMMIT: '--agent-tag-commit',
    SCHEDULE: '--agent-tag-schedule',
    ALERT: '--agent-tag-alert',
    NOTE: '--agent-tag-note',
  }
  const token = map[tag] ?? '--agent-default'
  const text = getColor(token)
  return { text, bg: tagBackground(text) }
}

export function qaColor(status: 'pass' | 'fail' | 'untested'): string {
  const map = {
    pass: '--qa-pass',
    fail: '--qa-fail',
    untested: '--qa-untested',
  }
  return getColor(map[status])
}

export function severityColor(severity: 'critical' | 'major' | 'minor'): string {
  const map = {
    critical: '--severity-critical',
    major: '--severity-major',
    minor: '--severity-minor',
  }
  return getColor(map[severity])
}

export function getProgressDefaultColor(): string {
  return getColor('--progress-default')
}

export function getProgressCriticalColor(): string {
  return getColor('--progress-critical')
}

export function getAgentStatColor(stat: 'completed' | 'in_progress' | 'blocked'): string {
  const map = {
    completed: '--agent-stat-completed',
    in_progress: '--agent-stat-in-progress',
    blocked: '--agent-stat-blocked',
  }
  return getColor(map[stat])
}

export function getStepStyle() {
  const color = getCanonicalAgentColor(TAG_STEP_AGENT)
  return { color, bg: tagBackground(color) }
}

export function getParallelStyle() {
  const color = getCanonicalAgentColor(TAG_PARALLEL_AGENT)
  return { color, bg: tagBackground(color) }
}

export function getAgentTargetStyle(agentId: string) {
  const color = getCanonicalAgentColor(agentId)
  return { color, bg: tagBackground(color) }
}

export function getComplexityPalette(): Record<string, { label: string; color: string }> {
  return {
    small: { label: 'S', color: getCanonicalAgentColor(COMPLEXITY_ROSTER_AGENT.small) },
    medium: { label: 'M', color: getCanonicalAgentColor(COMPLEXITY_ROSTER_AGENT.medium) },
    large: { label: 'L', color: getCanonicalAgentColor(COMPLEXITY_ROSTER_AGENT.large) },
    architectural: {
      label: 'A',
      color: getCanonicalAgentColor(COMPLEXITY_ROSTER_AGENT.architectural),
    },
  }
}

export function getAuditPassColor(): string {
  return getCanonicalAgentColor(AUDIT_PASS_AGENT)
}

export function getAuditFailColor(): string {
  return getCanonicalAgentColor(AUDIT_FAIL_AGENT)
}

export function getKanbanColumnColors(): Record<string, string> {
  return {
    todo: kanbanColor('todo'),
    in_progress: kanbanColor('in_progress'),
    review: kanbanColor('review'),
    done: kanbanColor('done'),
    blocked: kanbanColor('blocked'),
  }
}

export function getExecModeColors(): Record<string, string> {
  return {
    agent: execModeColor('agent'),
    pair: execModeColor('pair'),
    human: execModeColor('human'),
  }
}

export function getDomainColorsMap(): Record<string, string> {
  const result: Record<string, string> = {}
  for (const domain of Object.keys(DOMAIN_KEY_MAP)) {
    result[domain] = domainColor(domain)
  }
  return result
}

export {
  adjustHexHsl,
  hexWithAlpha,
  mixHex,
  swimLaneLabelColor,
  swimLaneRowBackground,
  tagBackground,
}
