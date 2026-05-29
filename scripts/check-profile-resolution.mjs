#!/usr/bin/env node

import { readFileSync } from 'fs'
import { dirname, join, resolve } from 'path'
import { Module } from 'module'
import { fileURLToPath, pathToFileURL } from 'url'
import * as ts from 'typescript'
import { resolveParserProjectPaths, resolveProjectPaths } from './lib/project-paths.mjs'
import {
  assert,
  ensureDir,
  tempDir,
  withTempEnv,
  writeJson,
  writeText,
  REPO_ROOT,
} from './check-support.mjs'

const __filename = fileURLToPath(import.meta.url)
const SCRIPT_ROOT = resolve(dirname(__filename), '..')

function compileRuntimeConfig() {
  const sourcePath = join(REPO_ROOT, 'src/main/config.ts')
  const sourceText = readFileSync(sourcePath, 'utf8')
  const { outputText } = ts.transpileModule(sourceText, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
    fileName: sourcePath,
  })

  const runtimeModule = new Module(sourcePath)
  runtimeModule.filename = sourcePath
  runtimeModule.paths = Module._nodeModulePaths(dirname(sourcePath))
  runtimeModule._compile(outputText, sourcePath)
  return runtimeModule.exports
}

async function loadMcpTrackerSnapshot(envOverrides, cacheKey) {
  return withTempEnv(envOverrides, async () => {
    const modulePath = join(REPO_ROOT, 'mcp-server/dist/tracker.js')
    const moduleUrl = `${pathToFileURL(modulePath).href}?${cacheKey}`
    return import(moduleUrl)
  })
}

function makeExternalProjectFixture(root) {
  ensureDir(join(root, 'docs'))

  writeText(join(root, 'README.md'), '# External example\n')
  writeText(
    join(root, 'docs/roadmap.md'),
    [
      '# THE BUILD ROADMAP',
      '',
      '## WEEK 1 - Example Foundation',
      '- [ ] Bootstrap the public example',
      '',
    ].join('\n')
  )
  writeText(
    join(root, 'docs/submission-checklist.md'),
    [
      '## 1. OAuth + Auth',
      '- \u2B1C Example checklist item',
      '',
    ].join('\n')
  )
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
  })
}

async function main() {
  const workspace = tempDir()
  const externalProject = join(workspace, 'external-example')
  ensureDir(externalProject)
  makeExternalProjectFixture(externalProject)

  const explicitEnv = {
    OWSSO_PROFILE: 'owsso',
    OWSSO_PROJECT_ROOT: externalProject,
    OWSSO_TRACKER_FILE: 'owsso-tracker.json',
    OWSSO_TASKS_DOC: 'docs/roadmap.md',
    OWSSO_MANIFESTO_DOC: 'docs/manifesto.md',
  }

  const runtimeConfig = await withTempEnv(explicitEnv, async () => compileRuntimeConfig())
  const mcpTracker = await loadMcpTrackerSnapshot(explicitEnv, 'explicit')
  const explicitProjectPaths = await withTempEnv(explicitEnv, async () => resolveProjectPaths())
  const owssoPaths = await withTempEnv(explicitEnv, async () =>
    resolveParserProjectPaths({
      parserId: 'owsso-markdown',
      argv: [
        '--profile=owsso',
        '--tasks-source=docs/roadmap.md',
        '--manifesto-source=docs/manifesto.md',
      ],
    })
  )

  assert(runtimeConfig.PROFILE_ID === 'owsso', 'runtime should honor explicit OWSSO_PROFILE=owsso')
  assert(runtimeConfig.PROJECT_ROOT === externalProject, 'runtime should resolve the explicit project root')
  assert(runtimeConfig.TRACKER_FILE === 'owsso-tracker.json', 'runtime should honor the explicit tracker filename')
  assert(runtimeConfig.TRACKER_PATH === join(externalProject, 'owsso-tracker.json'), 'runtime should build the tracker path from the explicit root and tracker file')
  assert(runtimeConfig.DOCS_PATHS.roadmap === join(externalProject, 'docs/roadmap.md'), 'runtime should resolve the roadmap doc override')
  assert(mcpTracker.PROFILE_ID === 'owsso', 'MCP tracker should honor explicit OWSSO_PROFILE=owsso')
  assert(mcpTracker.PROJECT_ROOT === externalProject, 'MCP tracker should resolve the explicit project root')
  assert(mcpTracker.TRACKER_FILE === 'owsso-tracker.json', 'MCP tracker should honor the explicit tracker filename')
  assert(mcpTracker.TRACKER_PATH === join(externalProject, 'owsso-tracker.json'), 'MCP tracker should build the tracker path from the explicit root and tracker file')
  assert(mcpTracker.DOCS_PATHS.manifesto === join(externalProject, 'docs/manifesto.md'), 'MCP tracker should resolve the manifesto override')

  assert(explicitProjectPaths.profileName === 'owsso', 'script resolution should honor explicit OWSSO_PROFILE=owsso')
  assert(explicitProjectPaths.projectRoot === externalProject, 'script resolution should resolve the explicit project root')
  assert(explicitProjectPaths.trackerFile === 'owsso-tracker.json', 'script resolution should honor the explicit tracker filename')

  assert(owssoPaths.consumerProfile === 'owsso', 'parser should inherit the explicit owsso consumer profile')
  assert(owssoPaths.projectRoot === externalProject, 'parser should resolve the explicit project root')
  assert(owssoPaths.trackerFile === 'owsso-tracker.json', 'parser should honor the explicit tracker filename')
  assert(owssoPaths.parserProfile === 'owsso', 'parser should resolve the owsso parser profile')
  assert(owssoPaths.tasksPath === join(externalProject, 'docs/roadmap.md'), 'parser should resolve the roadmap doc override')
  assert(owssoPaths.checklistPath === join(externalProject, 'docs/submission-checklist.md'), 'parser should still expose the conventional checklist path when present')
  assert(owssoPaths.manifestoPath === join(externalProject, 'docs/manifesto.md'), 'parser should resolve the manifesto override')

  const inferredEnv = {
    OWSSO_PROJECT_ROOT: externalProject,
  }

  const inferredRuntime = await withTempEnv(inferredEnv, async () => compileRuntimeConfig())
  const inferredProjectPaths = await withTempEnv(inferredEnv, async () => resolveProjectPaths())

  assert(inferredRuntime.PROFILE_ID === 'owsso', 'runtime should infer owsso when OWSSO_PROJECT_ROOT is set')
  assert(inferredProjectPaths.profileName === 'owsso', 'script resolution should infer owsso from project root')

  console.log('profile resolution checks passed')
  console.log(`workspace: ${workspace}`)
}

main().catch((error) => {
  console.error(`ERROR: ${error instanceof Error ? error.message : String(error)}`)
  process.exit(1)
})
