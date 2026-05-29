/**
 * Legacy markdown parser path — unchanged behavior for parser_version 1.
 * Wraps the existing parser.ts implementation (ACI / Talkstore / owsso markdown).
 */

import { parseAndGenerate, type ParseOptions, type TrackerState } from '../../parser'

export type LegacyParseOptions = ParseOptions

export function parseLegacyMarkdown(opts: LegacyParseOptions): {
  state: TrackerState
  counts: { milestones: number; subtasks: number; categories: number; checklistItems: number }
} {
  return parseAndGenerate(opts)
}
