#!/usr/bin/env node
/**
 * Sync Owsso skill specs from Drive into .claude/agents/ and extend roster.
 */
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'fs'
import { join, basename } from 'path'
import { fileURLToPath } from 'url'
import { dirname } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const APP_ROOT = join(__dirname, '..')
const SKILLS_ROOT =
  process.env.OWSSO_SKILLS_ROOT ||
  'h:\\My Drive\\owsso\\-   owsso-os\\skills'
const AGENTS_DIR = join(APP_ROOT, '.claude', 'agents')
const ROSTER_PATH = join(APP_ROOT, 'config', 'canonical-agent-roster.json')

const CODE_AGENTS = new Set(['explorer', 'researcher', 'auditor', 'builder', 'planner'])
const STUDIO_COLORS = [
  '#8B5CF6', '#EC4899', '#14B8A6', '#F59E0B', '#6366F1',
  '#10B981', '#F97316', '#06B6D4', '#84CC16', '#A855F7',
]

function titleCase(slug) {
  return slug.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
}

function parseSkillFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/)
  if (!match) return { meta: {}, body: content }
  const meta = {}
  for (const line of match[1].split('\n')) {
    const m = line.match(/^(\w+):\s*(.*)$/)
    if (m) meta[m[1]] = m[2].replace(/^['"]|['"]$/g, '').trim()
  }
  return { meta, body: match[2] }
}

function toAgentMd(slug, skillContent) {
  const { meta, body } = parseSkillFrontmatter(skillContent)
  const name = meta.name || slug
  const description = (meta.description || `Owsso studio agent: ${slug}`).replace(/\s+/g, ' ').trim()
  return `---
name: ${name}
description: ${description}
model: sonnet
allowed-tools:
  - Read
  - Write
  - Glob
  - Grep
  - mcp__owsso-os__get_task_context
  - mcp__owsso-os__get_task_summary
  - mcp__owsso-os__start_task
  - mcp__owsso-os__complete_task
  - mcp__owsso-os__log_action
---

# ${titleCase(slug)}

You are the **${titleCase(slug)}** Owsso studio agent. Load this profile when \`agent_target\` is \`${slug}\`.

## Workflow

1. Call \`get_task_context(task_id)\` for the assigned task.
2. Call \`start_task(task_id)\` before writing outputs.
3. Follow the skill spec below. Write artifacts to paths declared in the task context / project manifesto.
4. Call \`log_action\` for significant steps with \`agent_id: "${slug}"\`.
5. Call \`complete_task(task_id, summary)\` when deliverables exist.

---

${body.trim()}
`
}

const baseRoster = JSON.parse(readFileSync(ROSTER_PATH, 'utf-8'))
const baseIds = new Set(baseRoster.map((a) => a.id))
const studioAgents = []

const skillDirs = readdirSync(SKILLS_ROOT, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort()

let colorIdx = 0
for (const slug of skillDirs) {
  if (CODE_AGENTS.has(slug)) continue
  const skillPath = join(SKILLS_ROOT, slug, 'SKILL.md')
  if (!existsSync(skillPath)) continue

  const skillContent = readFileSync(skillPath, 'utf-8')
  const agentMd = toAgentMd(slug, skillContent)
  writeFileSync(join(AGENTS_DIR, `${slug}.md`), agentMd, 'utf-8')

  if (!baseIds.has(slug)) {
    studioAgents.push({
      id: slug,
      name: titleCase(slug),
      type: 'sub-agent',
      color: STUDIO_COLORS[colorIdx++ % STUDIO_COLORS.length],
      status: 'idle',
      permissions: ['read', 'write', 'mcp'],
      last_action_at: null,
      session_action_count: 0,
    })
  }
}

const merged = [...baseRoster, ...studioAgents]
writeFileSync(ROSTER_PATH, JSON.stringify(merged, null, 2) + '\n', 'utf-8')
console.log(`Synced ${skillDirs.length} skills → ${AGENTS_DIR}`)
console.log(`Added ${studioAgents.length} studio agents to roster`)
