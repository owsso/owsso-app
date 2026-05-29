import { describe, expect, it } from 'vitest'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { writeTrackerAtomic } from '@owsso/tracker-io'

describe('writeTrackerAtomic', () => {
  it('writes valid JSON to disk', async () => {
    const dir = join(tmpdir(), `owsso-tracker-io-${Date.now()}`)
    mkdirSync(dir, { recursive: true })
    const trackerPath = join(dir, 'owsso-tracker.json')
    const payload = { agent_log: [], project: { name: 'test' }, milestones: [] }

    await writeTrackerAtomic({
      trackerPath,
      serialize: () => JSON.stringify(payload),
    })

    const raw = readFileSync(trackerPath, 'utf-8')
    expect(JSON.parse(raw).project.name).toBe('test')
    rmSync(dir, { recursive: true, force: true })
  })
})
