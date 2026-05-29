import type Database from 'better-sqlite3'
import { getRetainerBurnById } from './retainer-burn.js'
import {
  AGENT_CONTEXT_PACK_TOKEN_CAP,
  assertWithinTokenCap,
  estimateTokens,
  truncateToTokenBudget,
} from './token-budget.js'

export interface AgentContextPackInput {
  project_id: string
  tracker_summary?: string | null
  roadmap_excerpt?: string | null
  manifesto_excerpt?: string | null
}

export interface AgentContextPack {
  project_id: string
  client: {
    id: string | null
    name: string | null
    lifecycle_stage: string | null
    currency: string | null
  }
  project: {
    id: string
    name: string
    status: string
    drive_folder: string | null
  }
  retainer: {
    name: string | null
    burn_percent: number | null
    warn_80: boolean
  } | null
  invoices: Array<{ id: string; number: string; status: string; total: number; currency: string }>
  tracker_summary: string | null
  roadmap_excerpt: string | null
  manifesto_excerpt: string | null
  token_estimate: number
  truncated: boolean
}

export function buildAgentContextPack(
  db: Database.Database,
  input: AgentContextPackInput
): AgentContextPack {
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(input.project_id) as
    | {
        id: string
        name: string
        status: string
        client_id: string | null
        drive_folder: string | null
        is_demo: number
      }
    | undefined
  if (!project) throw new Error('STUDIO_NOT_FOUND')

  let client: AgentContextPack['client'] = {
    id: null,
    name: null,
    lifecycle_stage: null,
    currency: null,
  }
  if (project.client_id) {
    const row = db.prepare('SELECT id, name, lifecycle_stage, currency FROM clients WHERE id = ?').get(
      project.client_id
    ) as { id: string; name: string; lifecycle_stage: string; currency: string } | undefined
    if (row) {
      client = {
        id: row.id,
        name: row.name,
        lifecycle_stage: row.lifecycle_stage,
        currency: row.currency,
      }
    }
  }

  let retainer: AgentContextPack['retainer'] = null
  if (project.client_id) {
    const r = db
      .prepare(
        `SELECT id, name FROM retainers WHERE client_id = ? AND status = 'active' ORDER BY updated_at DESC LIMIT 1`
      )
      .get(project.client_id) as { id: string; name: string } | undefined
    if (r) {
      const burn = getRetainerBurnById(db, r.id, project.is_demo === 1)
      retainer = {
        name: r.name,
        burn_percent: burn?.burn_percent ?? null,
        warn_80: burn?.warn_80 ?? false,
      }
    }
  }

  const invoices = project.client_id
    ? (db
        .prepare(
          `SELECT id, number, status, total, currency FROM invoices
           WHERE client_id = ? AND is_demo = 0 ORDER BY updated_at DESC LIMIT 8`
        )
        .all(project.client_id) as Array<{
        id: string
        number: string
        status: string
        total: number
        currency: string
      }>)
    : []

  let roadmap = input.roadmap_excerpt ?? null
  let manifesto = input.manifesto_excerpt ?? null
  let tracker = input.tracker_summary ?? null
  let truncated = false

  const packWithoutLongText: AgentContextPack = {
    project_id: project.id,
    client,
    project: {
      id: project.id,
      name: project.name,
      status: project.status,
      drive_folder: project.drive_folder,
    },
    retainer,
    invoices,
    tracker_summary: tracker,
    roadmap_excerpt: roadmap,
    manifesto_excerpt: manifesto,
    token_estimate: 0,
    truncated: false,
  }

  let { tokens, withinCap } = assertWithinTokenCap(packWithoutLongText, AGENT_CONTEXT_PACK_TOKEN_CAP)
  if (withinCap) {
    return { ...packWithoutLongText, token_estimate: tokens, truncated: false }
  }

  const longBudget = Math.floor(AGENT_CONTEXT_PACK_TOKEN_CAP * 0.35)
  if (roadmap) {
    roadmap = truncateToTokenBudget(roadmap, longBudget)
    truncated = true
  }
  if (manifesto) {
    manifesto = truncateToTokenBudget(manifesto, longBudget)
    truncated = true
  }
  if (tracker) {
    tracker = truncateToTokenBudget(tracker, longBudget)
    truncated = true
  }

  const pack: AgentContextPack = {
    ...packWithoutLongText,
    tracker_summary: tracker,
    roadmap_excerpt: roadmap,
    manifesto_excerpt: manifesto,
    truncated,
    token_estimate: 0,
  }

  ;({ tokens } = assertWithinTokenCap(pack, AGENT_CONTEXT_PACK_TOKEN_CAP))
  if (tokens > AGENT_CONTEXT_PACK_TOKEN_CAP && roadmap) {
    pack.roadmap_excerpt = truncateToTokenBudget(roadmap, Math.floor(AGENT_CONTEXT_PACK_TOKEN_CAP * 0.15))
    pack.truncated = true
    tokens = estimateTokens(JSON.stringify(pack))
  }

  pack.token_estimate = tokens
  return pack
}
