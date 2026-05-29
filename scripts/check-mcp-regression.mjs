#!/usr/bin/env node
/**
 * MCP workflow regression on the legacy testing profile (IMP-R-01).
 */
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..')
const FIXTURE = join(ROOT, 'fixtures/mcp-regression-project')
const CLI = join(ROOT, 'mcp-server/dist/cli.js')

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

function runCli(args, env) {
  const result = spawnSync(process.execPath, [CLI, ...args], {
    cwd: ROOT,
    env,
    encoding: 'utf-8',
    timeout: 60_000,
  })
  if (result.status !== 0) {
    throw new Error(
      `owsso-os ${args.join(' ')} failed (${result.status})\n${result.stderr || result.stdout}`,
    )
  }
  return result.stdout
}

function main() {
  if (!existsSync(CLI)) {
    throw new Error('MCP CLI not built — run npm run build:packages first')
  }

  const workspace = mkdtempSync(join(tmpdir(), 'owsso-mcp-reg-'))
  try {
    cpSync(FIXTURE, workspace, { recursive: true })
    const env = {
      ...process.env,
      OWSSO_PROJECT_ROOT: workspace,
      OWSSO_PROFILE: 'owsso',
    }

    const next = runCli(['get-next-actionable-tasks'], env)
    assert(next.includes('foundation_001') || next.toLowerCase().includes('actionable'), 'get-next-actionable-tasks returned tasks')

    const list = runCli(['list-tasks', '--status', 'todo'], env)
    assert(list.includes('foundation_001'), 'list-tasks should include foundation_001')

    const waves = runCli(['compute-waves', 'foundation'], env)
    assert(waves.length > 0, 'compute-waves should produce output')

    const prepare = runCli(['bulk-prepare', 'foundation', '--tier', 'medium'], env)
    assert(prepare.length > 0, 'bulk-prepare should produce output')

    const blocked = spawnSync(process.execPath, [CLI, 'complete-task', 'foundation_002', 'Regression attempt without precursor'], {
      cwd: ROOT,
      env,
      encoding: 'utf-8',
      timeout: 60_000,
    })
    assert(blocked.status === 1, 'complete-task should exit 1 when dependency gate fails')
    const blockedOut = `${blocked.stdout}\n${blocked.stderr}`
    assert(
      blockedOut.toLowerCase().includes('cannot complete') || blockedOut.toLowerCase().includes('blocked'),
      'complete-task should reject unmet dependency',
    )

    const trackerPath = join(workspace, 'owsso-tracker.json')
    const tracker = JSON.parse(readFileSync(trackerPath, 'utf-8'))
    const task = tracker.milestones
      .flatMap((m) => m.subtasks)
      .find((s) => s.id === 'foundation_001')
    assert(task, 'foundation_001 should exist in tracker')

    console.log('MCP regression checks passed')
    console.log(`workspace: ${workspace}`)
  } finally {
    rmSync(workspace, { recursive: true, force: true })
  }
}

main()
