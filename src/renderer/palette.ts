/** Re-exports from appearance/colors.ts — reads live CSS custom properties. */
import {
  domainColor,
  kanbanColor,
  execModeColor,
  getColor,
  getHero,
  hexWithAlpha,
  tagBackground,
  phaseColor,
  markerColor,
  auditRingColor,
  agentTagStyle,
  qaColor,
  severityColor,
  getProgressDefaultColor,
  getProgressCriticalColor,
  getAgentStatColor,
  getAuditPassColor,
  getAuditFailColor,
  getStepStyle,
  getParallelStyle,
  getAgentTargetStyle,
  getComplexityPalette,
} from './appearance/colors'

export { getCanonicalAgentColor, agentColorCssVar } from './appearance/agentColors'
export { useAppearanceColors } from './appearance/useAppearanceColors'
export { getTypographySize, getTypographySizePx } from './appearance/apply'

export {
  domainColor,
  kanbanColor,
  execModeColor,
  getColor,
  hexWithAlpha,
  tagBackground,
  phaseColor,
  markerColor,
  auditRingColor,
  agentTagStyle,
  qaColor,
  severityColor,
  getProgressDefaultColor,
  getProgressCriticalColor,
  getAgentStatColor,
  getAuditPassColor,
  getAuditFailColor,
  getStepStyle,
  getParallelStyle,
  getAgentTargetStyle,
  getComplexityPalette,
}

export const HERO = getHero()

export const MEADOW = {
  get 950() { return getColor('--theme-dark') },
  get 800() { return getColor('--theme-surface') },
  get 600() { return getHero() },
  get 400() { return getHero() },
  get 200() { return getColor('--theme-surface') },
  get 50() { return getColor('--theme-primary-text') },
}

export const WARM = {
  get terracotta() { return getColor('--palette-terracotta') },
  get terracottaLight() { return getColor('--palette-terracotta-light') },
  get rose() { return getColor('--palette-rose') },
  get lavender() { return getColor('--palette-lavender') },
  get sageMuted() { return getColor('--palette-sage-muted') },
  get olive() { return getColor('--palette-olive') },
  get forest() { return getHero() },
}

export const DOMAIN_COLORS: Record<string, string> = new Proxy({} as Record<string, string>, {
  get(_target, prop: string | symbol) {
    if (typeof prop !== 'string') return undefined
    return domainColor(prop)
  },
})

export const EXEC_MODE_COLORS: Record<string, string> = new Proxy({} as Record<string, string>, {
  get(_target, prop: string | symbol) {
    if (typeof prop !== 'string') return undefined
    return execModeColor(prop)
  },
})

export const KANBAN_COLUMN_COLORS: Record<string, string> = new Proxy({} as Record<string, string>, {
  get(_target, prop: string | symbol) {
    if (typeof prop !== 'string') return undefined
    return kanbanColor(prop)
  },
})

export const COMPLEXITY_PALETTE: Record<string, { label: string; color: string }> = new Proxy(
  {} as Record<string, { label: string; color: string }>,
  {
    get(_target, prop: string | symbol) {
      if (typeof prop !== 'string') return undefined
      return getComplexityPalette()[prop]
    },
  },
)

export const STEP_STYLE = {
  get color() { return getStepStyle().color },
  get bg() { return getStepStyle().bg },
}

export const PARALLEL_STYLE = {
  get color() { return getParallelStyle().color },
  get bg() { return getParallelStyle().bg },
}

export const AUDIT_PASS_COLOR = getAuditPassColor()
export const AUDIT_FAIL_COLOR = getAuditFailColor()

export const EXEC_MODE_LABELS: Record<string, string> = {
  agent: 'AGENT',
  pair: 'PAIR',
  human: 'HUMAN',
}
