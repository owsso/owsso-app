import roster from '../../../config/canonical-agent-roster.json'

export interface RosterAgent {
  id: string
  name: string
  color: string
}

const ROSTER = roster as RosterAgent[]

/** CSS var name for a canonical agent id, e.g. explorer → --agent-explorer */
export function agentColorCssVar(agentId: string): string {
  return `--agent-${agentId.replace(/_/g, '-')}`
}

function buildCanonicalAgentColorDefaultsFromRoster(): Record<string, string> {
  const result: Record<string, string> = {}
  for (const agent of ROSTER) {
    result[agentColorCssVar(agent.id)] = agent.color
  }
  return result
}

const AGENT_COLOR_DEFAULTS = buildCanonicalAgentColorDefaultsFromRoster()

/** Default color tokens seeded from config/canonical-agent-roster.json */
export function buildCanonicalAgentColorDefaults(): Record<string, string> {
  return AGENT_COLOR_DEFAULTS
}

/** Schema entries for the Appearance panel — one row per roster agent */
export function buildCanonicalAgentSchemaEntries() {
  return ROSTER.map((agent) => ({
    key: agentColorCssVar(agent.id),
    label: agent.name,
    group: 'Agent Roster' as const,
    type: 'color' as const,
    scope: 'shared' as const,
  }))
}

const LEGACY_AGENT_ID_ALIASES: Record<string, string> = {
  claude_chat: 'claude_code',
  luqman: 'owsso',
}

export function resolveAgentId(agentId: string): string {
  return LEGACY_AGENT_ID_ALIASES[agentId] ?? agentId
}

export function getCanonicalAgentColor(agentId: string): string {
  const resolved = resolveAgentId(agentId)
  const token = agentColorCssVar(resolved)
  if (typeof document !== 'undefined') {
    const val = getComputedStyle(document.documentElement).getPropertyValue(token).trim()
    if (val) return val
  }
  return AGENT_COLOR_DEFAULTS[token] ?? '#A8ACA0'
}

export const CANONICAL_AGENT_IDS = ROSTER.map((a) => a.id)
