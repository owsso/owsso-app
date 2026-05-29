import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ProjectProfileSchema, type ProjectProfile } from '@owsso/studio-types'
import { parseLegacyMarkdown, type LegacyParseOptions } from './profiles/aci-talkstore'
import { parseTemplatePipeline } from './profiles/template-pipeline'
import type { TrackerState } from '../parser.js'

const PROFILE_FILENAME = '.owsso-project.json'

export function readProjectProfile(projectRoot: string): ProjectProfile | null {
  const path = join(projectRoot, PROFILE_FILENAME)
  if (!existsSync(path)) return null
  try {
    const raw = JSON.parse(readFileSync(path, 'utf-8')) as unknown
    const parsed = ProjectProfileSchema.safeParse(raw)
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

export function resolveParserVersion(projectRoot: string): 1 | 2 {
  const profile = readProjectProfile(projectRoot)
  return profile?.parser_version ?? 1
}

export function parseProjectTracker(
  projectRoot: string,
  opts: Omit<LegacyParseOptions, 'outputPath'> & { outputPath: string }
): {
  state: TrackerState
  counts: { milestones: number; subtasks: number; categories: number; checklistItems: number }
  parserVersion: 1 | 2
} {
  const profile = readProjectProfile(projectRoot)
  const version = profile?.parser_version ?? 1

  if (version === 2 && profile) {
    const result = parseTemplatePipeline({ ...opts, profile })
    return { ...result, parserVersion: 2 }
  }

  const result = parseLegacyMarkdown(opts)
  return { ...result, parserVersion: 1 }
}
