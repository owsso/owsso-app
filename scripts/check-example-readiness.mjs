#!/usr/bin/env node

import { existsSync, readFileSync } from 'fs'
import { join } from 'path'
import { REPO_ROOT } from './check-support.mjs'

const issues = []
const EXAMPLE_ROOT = join(REPO_ROOT, 'examples', 'minimal-owsso-project')

function requireFile(relativePath) {
  const absolutePath = join(EXAMPLE_ROOT, relativePath)
  if (!existsSync(absolutePath)) {
    issues.push(`missing example file: examples/minimal-owsso-project/${relativePath}`)
    return null
  }
  return absolutePath
}

function requireIncludes(relativePath, snippets) {
  const absolutePath = requireFile(relativePath)
  if (!absolutePath) return

  const content = readFileSync(absolutePath, 'utf8')
  for (const snippet of snippets) {
    if (!content.includes(snippet)) {
      issues.push(`examples/minimal-owsso-project/${relativePath} is missing required text: ${snippet}`)
    }
  }
}

function main() {
  if (!existsSync(EXAMPLE_ROOT)) {
    console.error(`example root not found: ${EXAMPLE_ROOT}`)
    process.exit(1)
  }

  requireFile('README.md')
  requireFile('docs/roadmap.md')
  requireFile('docs/submission-checklist.md')
  requireFile('docs/manifesto.md')

  requireIncludes('README.md', [
    'Owsso OS',
    'owsso-os',
    'owsso` profile',
    'bootstrap, parser, tracker, and dashboard flow',
    'docs/roadmap.md',
    'tracker:parse:project-tasks',
    'owsso-markdown:owsso',
  ])

  requireIncludes('docs/roadmap.md', [
    'WEEK 1',
    'bootstrap',
    'docs/roadmap.md',
    'Generate the tracker file from `docs/roadmap.md`',
  ])

  requireIncludes('docs/submission-checklist.md', [
    'OWSSO_PROFILE=owsso',
    'Confirm bootstrap writes config for this project root.',
    'Confirm backup behavior is documented.',
  ])

  requireIncludes('docs/manifesto.md', [
    'Owsso OS',
    'Validate parser and profile selection before any write.',
  ])

  if (issues.length > 0) {
    console.error('example readiness check failed:')
    for (const issue of issues) {
      console.error(`- ${issue}`)
    }
    process.exit(1)
  }

  console.log('example readiness checks passed')
  console.log(`example: ${EXAMPLE_ROOT}`)
}

main()
