import { describe, it, expect } from 'vitest'
import { parseEnvFile } from '../src/main/env-file'
import { validateProjectsRootPath } from '../src/main/studio/projects-root'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

function formatEnvValue(value: string): string {
  if (/[\s#"]/.test(value)) return `"${value.replace(/"/g, '\\"')}"`
  return value
}

describe('parseEnvFile', () => {
  it('parses quoted paths with spaces', () => {
    const parsed = parseEnvFile('OWSSO_PROJECTS_ROOT="h:\\My Drive\\03-Projects"\n# comment\nFOO=bar')
    expect(parsed.OWSSO_PROJECTS_ROOT).toBe('h:\\My Drive\\03-Projects')
    expect(parsed.FOO).toBe('bar')
  })
})

describe('validateProjectsRootPath', () => {
  it('returns invalid when unset', () => {
    expect(validateProjectsRootPath(null).valid).toBe(false)
    expect(validateProjectsRootPath('   ').valid).toBe(false)
  })

  it('returns invalid when path does not exist', () => {
    const status = validateProjectsRootPath('C:\\definitely-not-a-real-owsso-path-xyz')
    expect(status.valid).toBe(false)
    expect(status.path).toBeTruthy()
  })

  it('accepts an existing directory', () => {
    const dir = mkdtempSync(join(tmpdir(), 'owsso-root-'))
    try {
      expect(validateProjectsRootPath(dir).valid).toBe(true)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})

describe('env value formatting', () => {
  it('quotes values with spaces', () => {
    expect(formatEnvValue('h:\\My Drive\\projects')).toBe('"h:\\My Drive\\projects"')
  })
})
