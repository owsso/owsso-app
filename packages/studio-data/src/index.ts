export { StudioValidationError } from './errors.js'
export { buildTodayPayload, isAgentKillSwitchActive, ACTIVE_PROJECT_WARN, ACTIVE_STATUSES } from './today.js'
export { searchStudio, getContextForProject } from './search.js'
export {
  addMonthsPreserveDay,
  addMonthsFromAnchor,
  resolveCurrentPeriod,
  periodElapsedPercent,
  isPeriodClosed,
  computeHoursBurnPercent,
  shouldWarn80,
} from './retainer-math.js'
export {
  loadRetainerBurnSnippets,
  getRetainerBurnById,
  buildRetainerBurnSnippet,
  sumBillableHoursForRetainer,
} from './retainer-burn.js'
export { getFxStaleness, convertCurrency } from './fx-staleness.js'
export type { FxStalenessLevel, FxStalenessResult } from './fx-staleness.js'
export { buildAgentContextPack } from './agent-context-pack.js'
export type { AgentContextPack, AgentContextPackInput } from './agent-context-pack.js'
export {
  estimateTokens,
  truncateToTokenBudget,
  assertWithinTokenCap,
  AGENT_CONTEXT_PACK_TOKEN_CAP,
} from './token-budget.js'
export {
  buildMailtoUri,
  buildWhatsAppUri,
  buildSendNotificationUri,
  isValidEmailForMailto,
  normalizePhoneForWhatsApp,
} from './notification-uri.js'
export type { SendChannel as NotificationSendChannel } from './notification-uri.js'
export {
  computeInvoiceTotals,
  computeLineTax,
  getClientDefaultTaxRate,
} from './tax-engine.js'
export {
  diffTrackerStates,
  hasTrackerDiff,
  stableStringify,
} from './tracker-diff.js'
export type { TrackerDiffEntry, TrackerDiffKind } from './tracker-diff.js'
