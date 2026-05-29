/** Rough OpenAI-style token estimate (~4 chars per token). */
export function estimateTokens(text: string): number {
  if (!text) return 0
  return Math.ceil(text.length / 4)
}

export function truncateToTokenBudget(text: string, maxTokens: number): string {
  if (maxTokens <= 0) return ''
  const maxChars = maxTokens * 4
  if (text.length <= maxChars) return text
  return `${text.slice(0, maxChars - 20).trimEnd()}\n\n[…truncated]`
}

export const AGENT_CONTEXT_PACK_TOKEN_CAP = 8000

export function assertWithinTokenCap(payload: unknown, cap: number = AGENT_CONTEXT_PACK_TOKEN_CAP): {
  tokens: number
  withinCap: boolean
} {
  const json = JSON.stringify(payload)
  const tokens = estimateTokens(json)
  return { tokens, withinCap: tokens <= cap }
}
