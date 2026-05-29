import { existsSync, readFileSync } from 'fs'
import { isAbsolute, join, resolve } from 'path'

const OWSSO_APP_ROOT = resolve(__dirname, '../..')
const PROFILES_ROOT = join(OWSSO_APP_ROOT, 'profiles')
const PROFILE_ID = 'owsso' as const

interface ConsumerProfileDocEntry {
  default_path: string
  compatibility_paths?: string[]
  required: boolean
}

interface ConsumerProfileManifest {
  id: typeof PROFILE_ID
  display_name: string
  project_root: {
    env_keys: string[]
  }
  tracker: {
    primary_filename: string
    compatibility_filenames: string[]
    default_creation_filename: string
  }
  docs: {
    tasks: ConsumerProfileDocEntry
    checklist: ConsumerProfileDocEntry
    manifesto: ConsumerProfileDocEntry
    roadmap_optional?: ConsumerProfileDocEntry
  }
}

function parseEnvFile(): Record<string, string> {
  const envPath = join(OWSSO_APP_ROOT, '.env')
  const values: Record<string, string> = {}

  try {
    const envContent = readFileSync(envPath, 'utf-8')
    for (const line of envContent.split('\n')) {
      const trimmed = line.trim()
      if (trimmed.startsWith('#') || !trimmed) continue
      const match = trimmed.match(/^([A-Z0-9_]+)\s*=\s*(.+)$/)
      if (match) values[match[1]] = match[2].trim()
    }
  } catch {
    // .env not found
  }

  return values
}

function readSetting(keys: string[]): string | null {
  const envFileValues = parseEnvFile()
  for (const key of keys) {
    const fromProcess = process.env[key]
    if (fromProcess?.trim()) return fromProcess.trim()
    const fromFile = envFileValues[key]
    if (fromFile?.trim()) return fromFile.trim()
  }
  return null
}

function resolveMaybeRelative(basePath: string, value: string): string {
  return isAbsolute(value) ? value : resolve(basePath, value)
}

function loadProfileManifest(): ConsumerProfileManifest {
  const manifestPath = join(PROFILES_ROOT, PROFILE_ID, 'manifest.json')
  if (!existsSync(manifestPath)) {
    throw new Error(`Owsso OS profile manifest not found at ${manifestPath}.`)
  }

  return JSON.parse(readFileSync(manifestPath, 'utf-8')) as ConsumerProfileManifest
}

function resolveProjectRoot(profile: ConsumerProfileManifest): string {
  const configured = readSetting(profile.project_root.env_keys)
  if (configured) return resolve(configured)

  throw new Error(
    'Project root is not set. Configure OWSSO_PROJECT_ROOT in your environment or .env file.'
  )
}

function resolveTrackerFile(projectRoot: string, profile: ConsumerProfileManifest): string {
  const configured = readSetting(['OWSSO_TRACKER_FILE', 'TRACKER_FILE'])
  if (configured) return configured

  const candidateFiles = [profile.tracker.primary_filename, ...profile.tracker.compatibility_filenames]
  for (const candidate of candidateFiles) {
    if (existsSync(join(projectRoot, candidate))) {
      return candidate
    }
  }

  return profile.tracker.default_creation_filename
}

function resolveDocPath(
  projectRoot: string,
  envKeys: string[],
  candidates: string[]
): string {
  const configured = readSetting(envKeys)
  if (configured) return resolveMaybeRelative(projectRoot, configured)

  for (const candidate of candidates) {
    const absolute = resolveMaybeRelative(projectRoot, candidate)
    if (existsSync(absolute)) return absolute
  }

  return resolveMaybeRelative(projectRoot, candidates[0])
}

function resolveOptionalDocPath(
  projectRoot: string,
  envKeys: string[],
  defaultPath: string
): string {
  return resolveDocPath(projectRoot, envKeys, [defaultPath])
}

export const PROFILE = loadProfileManifest()
export { PROFILE_ID }
export const PROJECT_ROOT = resolveProjectRoot(PROFILE)
export const TRACKER_FILE = resolveTrackerFile(PROJECT_ROOT, PROFILE)
export const TRACKER_PATH = join(PROJECT_ROOT, TRACKER_FILE)

const TASKS_PATH = resolveDocPath(PROJECT_ROOT, ['OWSSO_TASKS_DOC', 'TASKS_DOC'], [
  PROFILE.docs.tasks.default_path,
  ...(PROFILE.docs.tasks.compatibility_paths || []),
])

export const DOCS_PATHS = {
  tasks: TASKS_PATH,
  roadmap: TASKS_PATH,
  checklist: resolveDocPath(
    PROJECT_ROOT,
    ['OWSSO_CHECKLIST_DOC', 'CHECKLIST_DOC'],
    [PROFILE.docs.checklist.default_path, ...(PROFILE.docs.checklist.compatibility_paths || [])]
  ),
  manifesto: resolveOptionalDocPath(
    PROJECT_ROOT,
    ['OWSSO_MANIFESTO_DOC', 'MANIFESTO_DOC'],
    PROFILE.docs.manifesto.default_path
  ),
  roadmap_optional: PROFILE.docs.roadmap_optional
    ? resolveOptionalDocPath(
        PROJECT_ROOT,
        ['OWSSO_ROADMAP_DOC', 'ROADMAP_DOC'],
        PROFILE.docs.roadmap_optional.default_path
      )
    : null,
}
