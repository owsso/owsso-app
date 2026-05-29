import { existsSync, readFileSync, readdirSync, statSync } from 'fs'
import { join, resolve } from 'path'

import { getProjectKindTagsFromTracker, type ProjectKind } from '../common/projectKindCore'
import { configureWorkspace, getWorkspaceStatus, type WorkspaceStatus } from './workspace'

const DEFAULT_PROJECTS_ROOT = process.platform === 'win32'
  ? 'h:\\My Drive\\owsso\\-   owsso-os\\03-Projects'
  : join(process.env.HOME || '', 'Google Drive/My Drive/owsso/-   owsso-os/03-Projects')

export interface OwssoProjectEntry {
  id: string
  name: string
  path: string
  category: 'client' | 'personal' | 'test' | 'other'
  hasRoadmap: boolean
  hasTracker: boolean
  kindTags: ProjectKind[]
}

function isProjectFolder(dirPath: string): boolean {
  return (
    existsSync(join(dirPath, 'docs', 'roadmap.md')) ||
    existsSync(join(dirPath, 'owsso-tracker.json')) ||
    existsSync(join(dirPath, 'command-center-tracker.json'))
  )
}

function inferCategory(folderName: string, parentName: string | null): OwssoProjectEntry['category'] {
  if (folderName.startsWith('_')) return 'test'
  if (parentName === 'Client') return 'client'
  if (parentName === 'Personal') return 'personal'
  return 'other'
}

function loadProjectKindTags(projectPath: string): ProjectKind[] {
  const trackerCandidates = [
    join(projectPath, 'owsso-tracker.json'),
    join(projectPath, 'command-center-tracker.json'),
  ]

  for (const trackerPath of trackerCandidates) {
    if (!existsSync(trackerPath)) continue
    try {
      const tracker = JSON.parse(readFileSync(trackerPath, 'utf-8'))
      return getProjectKindTagsFromTracker(tracker)
    } catch {
      continue
    }
  }

  return ['general']
}

export function resolveOwssoProjectsRoot(): string {
  return process.env.OWSSO_PROJECTS_ROOT || DEFAULT_PROJECTS_ROOT
}

export function listOwssoProjects(): OwssoProjectEntry[] {
  const root = resolveOwssoProjectsRoot()
  if (!existsSync(root)) return []

  const entries: OwssoProjectEntry[] = []

  function scanDir(dirPath: string, parentName: string | null) {
    let items: string[]
    try {
      items = readdirSync(dirPath)
    } catch {
      return
    }

    for (const name of items) {
      if (name.startsWith('.')) continue
      const fullPath = join(dirPath, name)
      let st
      try {
        st = statSync(fullPath)
      } catch {
        continue
      }
      if (!st.isDirectory()) continue

      if (isProjectFolder(fullPath)) {
        entries.push({
          id: fullPath,
          name,
          path: fullPath,
          category: inferCategory(name, parentName),
          hasRoadmap: existsSync(join(fullPath, 'docs', 'roadmap.md')),
          hasTracker:
            existsSync(join(fullPath, 'owsso-tracker.json')) ||
            existsSync(join(fullPath, 'command-center-tracker.json')),
          kindTags: loadProjectKindTags(fullPath),
        })
      } else if (['Client', 'Personal'].includes(name)) {
        scanDir(fullPath, name)
      }
    }
  }

  scanDir(root, null)
  return entries.sort((a, b) => a.name.localeCompare(b.name))
}

export async function switchOwssoProject(projectPath: string): Promise<WorkspaceStatus> {
  const resolved = resolve(projectPath)
  if (!isProjectFolder(resolved)) {
    throw new Error(`Not a valid Owsso project folder: ${resolved}`)
  }
  configureWorkspace(resolved, 'owsso')
  return getWorkspaceStatus()
}
