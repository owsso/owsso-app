import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { _electron as electron, type ElectronApplication, type Page } from '@playwright/test'

const axeSource = readFileSync(join(process.cwd(), 'node_modules/axe-core/axe.min.js'), 'utf8')

function resolveElectronExecutable(): string {
  const distDir = join(process.cwd(), 'node_modules', 'electron', 'dist')
  const candidates =
    process.platform === 'win32'
      ? ['electron.exe']
      : process.platform === 'darwin'
        ? ['Electron.app/Contents/MacOS/Electron']
        : ['electron']

  for (const candidate of candidates) {
    const executablePath = join(distDir, candidate)
    if (existsSync(executablePath)) return executablePath
  }

  throw new Error(`Electron executable not found under ${distDir}`)
}

export function readPlaywrightEnv(): Record<string, string> {
  const envPath = join(process.cwd(), '.playwright', 'env.json')
  return JSON.parse(readFileSync(envPath, 'utf-8')) as Record<string, string>
}

export async function launchOwssoApp(): Promise<{ app: ElectronApplication; page: Page }> {
  const extraEnv = readPlaywrightEnv()
  const mainEntry = join(process.cwd(), 'out/main/index.js')

  const app = await electron.launch({
    executablePath: resolveElectronExecutable(),
    cwd: process.cwd(),
    args: [mainEntry, '--disable-gpu', '--no-sandbox'],
    env: {
      ...process.env,
      ...extraEnv,
      OWSSO_E2E: '1',
      ELECTRON_DISABLE_SECURITY_WARNINGS: 'true',
    },
    timeout: 60_000,
  })

  const page = await app.firstWindow({ timeout: 60_000 })
  await page.waitForLoadState('domcontentloaded')
  return { app, page }
}

export async function waitForStudioShell(page: Page): Promise<void> {
  await page.waitForLoadState('domcontentloaded')
  await page.keyboard.press('Control+0').catch(() => undefined)
  await page.waitForSelector('[data-testid="home-view"], [data-testid="home-setup"]', {
    timeout: 60_000,
  })
}

export async function closeOwssoApp(app: ElectronApplication): Promise<void> {
  await app.close()
  await new Promise((resolve) => setTimeout(resolve, 750))
}

export async function runAxeAudit(page: Page): Promise<{ violations: Array<{ impact?: string }> }> {
  await page.evaluate((source) => {
    const script = document.createElement('script')
    script.textContent = source
    document.documentElement.appendChild(script)
  }, axeSource)

  return page.evaluate(async () => {
    const axe = (window as unknown as { axe: { run: (context: unknown, options: unknown) => Promise<{ violations: Array<{ impact?: string }> }> } }).axe
    return axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
      rules: { 'color-contrast': { enabled: false } },
    })
  })
}
