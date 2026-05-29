#!/usr/bin/env node

import { join } from 'path'
import { REPO_ROOT, assert, ensureDir, tempDir, writeJson, writeText, runNode } from './check-support.mjs'

function makeOwssoFixture(root) {
  ensureDir(join(root, 'docs'))
  writeText(join(root, 'docs/roadmap.md'), '# THE BUILD ROADMAP\n\n### WEEK 1 - Example\n- [ ] Example task\n')
  writeText(join(root, 'docs/tasks.md'), '# THE BUILD ROADMAP\n\n### WEEK 1 - Legacy Example\n- [ ] Legacy task path\n')
  writeText(join(root, 'docs/submission-checklist.md'), '## 1. OAuth + Auth\n- ⬜ Example checklist item\n')
  writeText(join(root, 'docs/manifesto.md'), '# Example manifesto\n')
  writeJson(join(root, 'owsso-tracker.json'), {
    project: {
      parser_profile: 'owsso',
      parser_id: 'owsso-markdown',
      parser_source_pairing: 'owsso-markdown:owsso',
      tasks_source: 'docs/roadmap.md',
      checklist_source: 'docs/submission-checklist.md',
      manifesto_source: 'docs/manifesto.md',
      source_files: {
        tasks: 'docs/roadmap.md',
        checklist: 'docs/submission-checklist.md',
        manifesto: 'docs/manifesto.md',
      },
    },
    milestones: [],
    submission_checklist: { categories: [] },
  })
}

function assertFailure(result, expectedMessagePart) {
  assert(result.status !== 0, 'expected command to fail')
  const combined = `${result.stdout || ''}\n${result.stderr || ''}`
  assert(combined.includes(expectedMessagePart), `expected output to include: ${expectedMessagePart}`)
  assert(!/\n\s*at\s+/.test(result.stderr || ''), 'expected an operator-readable failure without a stack trace')
}

async function main() {
  const workspace = tempDir()
  const owssoRoot = join(workspace, 'owsso-project')
  ensureDir(owssoRoot)
  makeOwssoFixture(owssoRoot)

  const sourceMismatch = runNode(
    [
      'scripts/parse-markdown.mjs',
      '--consumer-profile=owsso',
      '--profile=owsso',
      '--tasks-source=docs/not-a-source.md',
      '--dry-run',
    ],
    {
      cwd: REPO_ROOT,
      env: {
        OWSSO_PROJECT_ROOT: owssoRoot,
        OWSSO_TRACKER_FILE: 'owsso-tracker.json',
      },
      expectStatus: 1,
      label: 'parse-markdown source mismatch',
    }
  )
  assertFailure(sourceMismatch, 'Project roadmap document for parser "owsso-markdown" with profile "owsso" must resolve')

  const legacyTasksPathRejected = runNode(
    [
      'scripts/parse-markdown.mjs',
      '--consumer-profile=owsso',
      '--profile=owsso',
      '--tasks-source=docs/tasks.md',
      '--dry-run',
    ],
    {
      cwd: REPO_ROOT,
      env: {
        OWSSO_PROJECT_ROOT: owssoRoot,
        OWSSO_TRACKER_FILE: 'owsso-tracker.json',
      },
      expectStatus: 1,
      label: 'parse-markdown legacy tasks path rejected',
    }
  )
  assertFailure(legacyTasksPathRejected, 'must resolve to docs/roadmap.md')

  const successfulDryRun = runNode(
    [
      'scripts/parse-markdown.mjs',
      '--consumer-profile=owsso',
      '--profile=owsso',
      '--tasks-source=docs/roadmap.md',
      '--dry-run',
    ],
    {
      cwd: REPO_ROOT,
      env: {
        OWSSO_PROJECT_ROOT: owssoRoot,
        OWSSO_TRACKER_FILE: 'owsso-tracker.json',
      },
      expectStatus: 0,
      label: 'parse-markdown owsso dry-run',
    }
  )
  assert(
    (successfulDryRun.stdout || '').includes('Parser/source pairing: owsso-markdown:owsso'),
    'owsso parser should stamp trackers with owsso-markdown:owsso'
  )

  console.log('parser/profile mismatch checks passed')
  console.log(`workspace: ${workspace}`)
}

main().catch((error) => {
  console.error(`ERROR: ${error instanceof Error ? error.message : String(error)}`)
  process.exit(1)
})
