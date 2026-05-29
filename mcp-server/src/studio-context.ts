import type Database from 'better-sqlite3'
import { buildAgentContextPack } from '@owsso/studio-data'
import { buildProjectStatus } from './context.js'
import { readFileSafe, DOCS_PATHS, type TrackerState } from './tracker.js'

export function assembleAgentContextPack(
  db: Database.Database,
  projectId: string,
  state: TrackerState | null
) {
  let trackerSummary: string | null = null
  let roadmapExcerpt: string | null = null
  let manifestoExcerpt: string | null = null

  if (state) {
    trackerSummary = buildProjectStatus(state)
    const roadmap = readFileSafe(DOCS_PATHS.roadmap)
    if (roadmap) roadmapExcerpt = roadmap.slice(0, 12000)
    const manifesto = readFileSafe(DOCS_PATHS.manifesto)
    if (manifesto) manifestoExcerpt = manifesto.slice(0, 8000)
  }

  return buildAgentContextPack(db, {
    project_id: projectId,
    tracker_summary: trackerSummary,
    roadmap_excerpt: roadmapExcerpt,
    manifesto_excerpt: manifestoExcerpt,
  })
}
