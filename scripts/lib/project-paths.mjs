import { join, resolve } from 'path'

import {
  OWSSO_APP_ROOT,
  loadProfileManifest,
  loadProfileManifests,
  readSetting,
  resolveConsumerProfile,
  resolveParserProjectPaths,
  resolveProjectFile,
  resolveProjectPaths,
  resolveProjectRoot,
  resolveProfileName,
  resolveProfileNameFromCliAlias,
  resolveProfileNameFromTrackerFile,
  resolveRelativeTo,
  resolveTrackerFile,
  resolveTrackerProjectPaths,
  toProjectRelativePath,
} from './profile-manifests.mjs'

export {
  OWSSO_APP_ROOT,
  loadProfileManifest,
  loadProfileManifests,
  readSetting,
  resolveConsumerProfile,
  resolveParserProjectPaths,
  resolveProjectFile,
  resolveProjectPaths,
  resolveProjectRoot,
  resolveProfileName,
  resolveProfileNameFromCliAlias,
  resolveProfileNameFromTrackerFile,
  resolveRelativeTo,
  resolveTrackerFile,
  resolveTrackerProjectPaths,
  toProjectRelativePath,
}

function parseBooleanSetting(value) {
  if (!value) return null

  switch (value.trim().toLowerCase()) {
    case '1':
    case 'true':
    case 'yes':
    case 'on':
      return true
    case '0':
    case 'false':
    case 'no':
    case 'off':
      return false
    default:
      return null
  }
}

export function getTrackerWriteGuardError(targetPath) {
  const configuredAllowance = parseBooleanSetting(
    readSetting(['OWSSO_ALLOW_TRACKER_WRITES', 'ALLOW_TRACKER_WRITES'])
  )

  if (configuredAllowance === false) {
    return `Tracker writes are disabled by configuration for ${targetPath}.`
  }

  return null
}

export function assertTrackerWriteAllowed(targetPath) {
  const error = getTrackerWriteGuardError(targetPath)
  if (error) throw new Error(error)
}
