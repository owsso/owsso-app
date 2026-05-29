#!/usr/bin/env node

import { spawnSync } from 'node:child_process'

const isCi = process.env.CI === 'true' || process.env.CI === '1'
const args = ['@electron/rebuild', '-f', '-w', 'better-sqlite3']

const result = spawnSync('npx', args, {
  stdio: 'inherit',
  shell: true,
})

if (result.status === 0) {
  process.exit(0)
}

const message =
  'Native module rebuild for Electron failed (better-sqlite3). Playwright e2e uses fixture IPC when OWSSO_E2E=1, but production builds still need @electron/rebuild on this machine.'

if (isCi) {
  console.error(message)
  process.exit(result.status ?? 1)
}

console.warn(message)
