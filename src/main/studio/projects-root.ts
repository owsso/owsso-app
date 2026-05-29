import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { BrowserWindow, dialog } from 'electron'
import { readEnvVar, upsertEnvVar } from '../env-file'

export const PROJECTS_ROOT_ENV_KEY = 'OWSSO_PROJECTS_ROOT'

export type ProjectsRootStatus = {
  valid: boolean
  path: string | null
  reason?: string
}

export function validateProjectsRootPath(raw: string | null | undefined): ProjectsRootStatus {
  const trimmed = raw?.trim()
  if (!trimmed) {
    return { valid: false, path: null, reason: 'OWSSO_PROJECTS_ROOT is not set.' }
  }
  const path = resolve(trimmed)
  if (!existsSync(path)) {
    return { valid: false, path, reason: 'OWSSO_PROJECTS_ROOT path does not exist.' }
  }
  return { valid: true, path }
}

export function getProjectsRootStatus(): ProjectsRootStatus {
  return validateProjectsRootPath(readEnvVar(PROJECTS_ROOT_ENV_KEY))
}

export function setProjectsRootPath(rawPath: string): ProjectsRootStatus {
  const status = validateProjectsRootPath(rawPath)
  if (!status.valid || !status.path) {
    throw new Error(status.reason ?? 'Invalid projects root.')
  }
  upsertEnvVar(PROJECTS_ROOT_ENV_KEY, status.path)
  return status
}

export async function chooseProjectsRootPath(): Promise<{
  canceled: boolean
  status: ProjectsRootStatus
}> {
  const parent =
    BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0] ?? null

  const result = parent
    ? await dialog.showOpenDialog(parent, {
        title: 'Choose your 03-Projects folder',
        properties: ['openDirectory', 'createDirectory'],
      })
    : { canceled: true, filePaths: [] as string[] }

  if (result.canceled || result.filePaths.length === 0) {
    return { canceled: true, status: getProjectsRootStatus() }
  }

  const status = setProjectsRootPath(result.filePaths[0])
  return { canceled: false, status }
}
