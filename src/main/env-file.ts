import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const OWSSO_APP_ROOT = resolve(__dirname, '../..')
export const ENV_FILE_PATH = join(OWSSO_APP_ROOT, '.env')

export function parseEnvFile(content: string): Record<string, string> {
  const values: Record<string, string> = {}
  for (const line of content.split('\n')) {
    const trimmed = line.trim()
    if (trimmed.startsWith('#') || !trimmed) continue
    const match = trimmed.match(/^([A-Z0-9_]+)\s*=\s*(.+)$/)
    if (!match) continue
    let value = match[2].trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    values[match[1]] = value
  }
  return values
}

function formatEnvValue(value: string): string {
  if (/[\s#"]/.test(value)) return `"${value.replace(/"/g, '\\"')}"`
  return value
}

export function readEnvVar(key: string): string | null {
  const fromProcess = process.env[key]?.trim()
  if (fromProcess) return fromProcess

  if (!existsSync(ENV_FILE_PATH)) return null
  try {
    const fromFile = parseEnvFile(readFileSync(ENV_FILE_PATH, 'utf-8'))[key]?.trim()
    return fromFile || null
  } catch {
    return null
  }
}

export function upsertEnvVar(key: string, value: string): void {
  const formatted = `${key}=${formatEnvValue(value)}`
  let lines: string[] = []
  let replaced = false

  if (existsSync(ENV_FILE_PATH)) {
    lines = readFileSync(ENV_FILE_PATH, 'utf-8').split('\n')
    lines = lines.map((line) => {
      const trimmed = line.trim()
      if (trimmed.startsWith('#') || !trimmed) return line
      if (trimmed.startsWith(`${key}=`)) {
        replaced = true
        return formatted
      }
      return line
    })
  }

  if (!replaced) {
    if (lines.length > 0 && lines[lines.length - 1] !== '') lines.push('')
    lines.push(formatted)
  }

  writeFileSync(ENV_FILE_PATH, lines.join('\n'), 'utf-8')
  process.env[key] = value
}
