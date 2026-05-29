import { app } from 'electron'
import { createWriteStream, existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import archiver from 'archiver'
import { getWorkspaceStatus } from './workspace'

export interface DiagnosticExportOptions {
  verbosePii?: boolean
  orphanTaskCount?: number
}

function appDataRoot(): string {
  return join(app.getPath('userData'), 'data')
}

function logsDir(): string {
  return join(app.getPath('userData'), 'logs')
}

function crashesDir(): string {
  return join(logsDir(), 'crashes')
}

export function ensureAppDataDirs(): void {
  for (const dir of [appDataRoot(), logsDir(), crashesDir(), join(app.getPath('userData'), 'cache'), join(app.getPath('userData'), 'backups')]) {
    mkdirSync(dir, { recursive: true })
  }
}

function redactLine(line: string, verbosePii: boolean): string {
  if (verbosePii) return line
  return line
    .replace(/"client\.name"\s*:\s*"[^"]*"/g, '"client.name":"[redacted]"')
    .replace(/"trn"\s*:\s*"[^"]*"/g, '"trn":"[redacted]"')
    .replace(/"amount"\s*:\s*[\d.]+/g, '"amount":[redacted]')
    .replace(/"email[^"]*"\s*:\s*"[^"]*"/gi, '"email":"[redacted]"')
    .replace(/"phone[^"]*"\s*:\s*"[^"]*"/gi, '"phone":"[redacted]"')
}

async function zipDirectory(
  archive: archiver.Archiver,
  dir: string,
  destPrefix: string,
  verbosePii: boolean
): Promise<void> {
  if (!existsSync(dir)) return
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    const st = statSync(full)
    if (st.isDirectory()) {
      await zipDirectory(archive, full, `${destPrefix}/${name}`, verbosePii)
    } else {
      const content = redactLine(readFileSync(full, 'utf-8'), verbosePii)
      archive.append(content, { name: `${destPrefix}/${name}` })
    }
  }
}

export async function exportDiagnostics(options: DiagnosticExportOptions = {}): Promise<string> {
  ensureAppDataDirs()
  const verbosePii = options.verbosePii ?? false
  const outDir = join(app.getPath('userData'), 'cache')
  mkdirSync(outDir, { recursive: true })
  const zipPath = join(outDir, `owsso-diagnostics-${Date.now()}.zip`)
  const output = createWriteStream(zipPath)
  const archive = archiver('zip', { zlib: { level: 9 } })

  const done = new Promise<void>((resolve, reject) => {
    output.on('close', () => resolve())
    archive.on('error', reject)
  })

  archive.pipe(output)

  const status = await getWorkspaceStatus()
  archive.append(
    JSON.stringify(
      {
        appVersion: app.getVersion(),
        platform: process.platform,
        workspace: status,
        orphanTaskCount: options.orphanTaskCount ?? null,
        exportedAt: new Date().toISOString(),
        verbosePii,
      },
      null,
      2
    ),
    { name: 'manifest.json' }
  )

  await zipDirectory(archive, logsDir(), 'logs', verbosePii)

  const crashDir = crashesDir()
  if (existsSync(crashDir)) {
    const crashes = readdirSync(crashDir)
      .map((name) => ({ name, mtime: statSync(join(crashDir, name)).mtimeMs }))
      .sort((a, b) => b.mtime - a.mtime)
      .slice(0, 5)
    for (const { name } of crashes) {
      archive.file(join(crashDir, name), { name: `crashes/${name}` })
    }
  }

  await archive.finalize()
  await done
  return zipPath
}
