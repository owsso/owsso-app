import { app, BrowserWindow, dialog, ipcMain, Menu } from 'electron'
import path from 'path'
import fs from 'fs'
import crypto from 'crypto'

if (process.env.OWSSO_E2E === '1' && process.env.OWSSO_USER_DATA) {
  app.setPath('userData', process.env.OWSSO_USER_DATA)
}

import { writeTrackerAtomic } from '@owsso/tracker-io'
import { mergeCanonicalAgentRoster } from './canonical-agents'
import { commitAndPush } from './git'
import { fetchGtmMetrics } from './gtm-metrics'
import { ensureAppDataDirs } from './diagnostics'
import { initStudioIpc } from './studio/ipc-stubs'
import { checkpointStudioDatabase, closeStudioDatabase } from './studio/database'
import {
  configureWorkspace,
  createStarterRoadmap,
  generateTrackerForWorkspace,
  getWorkspaceStatus,
  importRoadmap,
} from './workspace'
import { listOwssoProjects, switchOwssoProject } from './owsso-projects'
import {
  commitTrackerRegenerate,
  previewTrackerRegenerate,
  readProfileForProject,
} from './template-regenerate'
import type { TrackerState } from './parser'
import { loadWindowState, trackWindowState } from './window-state'

let mainWindow: BrowserWindow | null = null
let fileWatcher: fs.FSWatcher | null = null
let watchedTrackerPath: string | null = null
let lastWriteTime = 0

const TITLE_BAR_HEIGHT = 48

let savedChromeColor = '#161714'

function pickTitleBarSymbolColor(bgHex: string): string {
  const raw = bgHex.trim().replace('#', '')
  if (raw.length !== 6) return '#2C2F2A'
  const r = parseInt(raw.slice(0, 2), 16)
  const g = parseInt(raw.slice(2, 4), 16)
  const b = parseInt(raw.slice(4, 6), 16)
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return luminance > 0.6 ? '#2C2F2A' : '#F5F6F2'
}

function applyTitleBarOverlay(): void {
  if (!mainWindow || process.platform !== 'win32') return

  mainWindow.setTitleBarOverlay({
    color: savedChromeColor,
    symbolColor: pickTitleBarSymbolColor(savedChromeColor),
    height: TITLE_BAR_HEIGHT,
  })
}

function syncWindowChrome(color: string): void {
  if (!mainWindow) return
  const bg = color.trim()
  if (!/^#[0-9A-Fa-f]{6}$/i.test(bg)) return

  savedChromeColor = bg
  mainWindow.setBackgroundColor(bg)
  applyTitleBarOverlay()
}

let lastContentHash: string | null = null

async function readTrackerFileAsync(trackerPath: string | null): Promise<string> {
  if (!trackerPath) throw new Error('No tracker path provided.')

  let lastErr: any = null
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const raw = await fs.promises.readFile(trackerPath, 'utf-8')
      if (!raw || raw.trim() === '') {
        throw new Error('File is empty.')
      }
      const parsed = JSON.parse(raw)
      
      // Validate structure
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('Invalid JSON structure (not an object).')
      }
      if (!parsed.project || typeof parsed.project !== 'object') {
        throw new Error('Tracker is missing "project" metadata.')
      }
      if (!Array.isArray(parsed.milestones)) {
        throw new Error('Tracker is missing "milestones" array.')
      }
      if (!parsed.submission_checklist || typeof parsed.submission_checklist !== 'object') {
        throw new Error('Tracker is missing "submission_checklist" object.')
      }
      if (!Array.isArray(parsed.agents)) {
        throw new Error('Tracker is missing "agents" array.')
      }

      parsed.agents = mergeCanonicalAgentRoster(parsed.agents)
      return JSON.stringify(parsed, null, 2)
    } catch (err) {
      lastErr = err
      if (attempt < 3) {
        await new Promise((resolve) => setTimeout(resolve, 50))
      }
    }
  }
  throw lastErr || new Error('Failed to read tracker file after 3 attempts.')
}

function createWindow(): void {
  const isMac = process.platform === 'darwin'
  const isWin = process.platform === 'win32'
  const saved = loadWindowState({ width: 1400, height: 900 })

  mainWindow = new BrowserWindow({
    x: saved.x,
    y: saved.y,
    width: saved.width,
    height: saved.height,
    minWidth: 1200,
    minHeight: 800,
    backgroundColor: '#161714',
    title: 'Owsso OS',
    autoHideMenuBar: true,
    ...(isMac
      ? {
          titleBarStyle: 'hiddenInset' as const,
          trafficLightPosition: { x: 16, y: 16 },
        }
      : isWin
        ? {
            titleBarStyle: 'hidden' as const,
            titleBarOverlay: {
              color: '#161714',
              symbolColor: '#F5F6F2',
              height: TITLE_BAR_HEIGHT,
            },
          }
        : {}),
    show: false,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  mainWindow.once('ready-to-show', () => {
    if (saved.isMaximized) {
      mainWindow?.maximize()
    }
    applyTitleBarOverlay()
    mainWindow?.show()
  })

  if (mainWindow) {
    trackWindowState(mainWindow)
  }

  if (process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'))
  }
}

let watchTimeout: NodeJS.Timeout | null = null

function stopFileWatcher(): void {
  if (fileWatcher) {
    fileWatcher.close()
    fileWatcher = null
  }
  if (watchTimeout) {
    clearTimeout(watchTimeout)
    watchTimeout = null
  }
  watchedTrackerPath = null
}

async function restartFileWatcher(): Promise<void> {
  stopFileWatcher()

  const status = await getWorkspaceStatus()
  if (!status.trackerExists || !status.trackerPath) return

  try {
    watchedTrackerPath = status.trackerPath
    fileWatcher = fs.watch(status.trackerPath, (eventType) => {
      if (eventType !== 'change') return

      if (watchTimeout) clearTimeout(watchTimeout)
      watchTimeout = setTimeout(async () => {
        if (!watchedTrackerPath) return
        try {
          const content = await readTrackerFileAsync(watchedTrackerPath)
          const newHash = crypto.createHash('sha256').update(content).digest('hex')
          
          if (newHash !== lastContentHash) {
            lastContentHash = newHash
            if (mainWindow) {
              mainWindow.webContents.send('tracker:updated', content)
            }
          }
        } catch (err) {
          console.warn('Watcher failed to read tracker file:', err)
        }
      }, 100)
    })
  } catch (err) {
    console.error('Failed to start file watcher:', err)
    stopFileWatcher()
  }
}

// ─── IPC Handlers ────────────────────────────────────────────────────────────

ipcMain.handle('tracker:read', async () => {
  const status = await getWorkspaceStatus()
  if (!status.trackerExists || !status.trackerPath) return null
  try {
    const content = await readTrackerFileAsync(status.trackerPath)
    lastContentHash = crypto.createHash('sha256').update(content).digest('hex')
    return content
  } catch (err) {
    console.error('Failed to read tracker:', err)
    throw err
  }
})

ipcMain.handle('tracker:write', async (_event, jsonString: string) => {
  const status = await getWorkspaceStatus()
  if (!status.trackerPath) {
    return { success: false, error: 'No active tracker path is configured yet.' }
  }

  try {
    JSON.parse(jsonString)
    lastWriteTime = Date.now()
    lastContentHash = crypto.createHash('sha256').update(jsonString).digest('hex')

    await writeTrackerAtomic({
      trackerPath: status.trackerPath,
      serialize: () => jsonString,
      prepare: (parsed) => {
        const state = parsed as { agents?: unknown[] }
        if (Array.isArray(state.agents)) {
          state.agents = mergeCanonicalAgentRoster(state.agents as Parameters<typeof mergeCanonicalAgentRoster>[0])
        }
      },
    })

    await restartFileWatcher()
    return { success: true }
  } catch (err) {
    return { success: false, error: String(err) }
  }
})

ipcMain.handle('tracker:path', async () => {
  const status = await getWorkspaceStatus()
  return status.trackerPath
})

ipcMain.handle('tracker:fileInfo', async () => {
  const status = await getWorkspaceStatus()
  if (!status.trackerPath || !status.trackerExists) {
    return { exists: false, size: 0, lastModified: null, watcherActive: false }
  }

  try {
    const stat = fs.statSync(status.trackerPath)
    return {
      exists: true,
      size: stat.size,
      lastModified: stat.mtime.toISOString(),
      watcherActive: fileWatcher !== null && watchedTrackerPath === status.trackerPath,
    }
  } catch {
    return { exists: false, size: 0, lastModified: null, watcherActive: false }
  }
})

ipcMain.handle('workspace:getStatus', async () => {
  return getWorkspaceStatus()
})

ipcMain.handle('workspace:chooseProjectFolder', async () => {
  if (!mainWindow) {
    return { canceled: true, status: await getWorkspaceStatus() }
  }

  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory', 'createDirectory'],
  })

  if (result.canceled || result.filePaths.length === 0) {
    return { canceled: true, status: await getWorkspaceStatus() }
  }

  const status = configureWorkspace(result.filePaths[0])
  await restartFileWatcher()
  return { canceled: false, status }
})

ipcMain.handle('workspace:createStarterRoadmap', async () => {
  const status = await getWorkspaceStatus()
  if (!status.projectRoot) {
    throw new Error('Choose a project folder before creating a roadmap.')
  }

  const result = createStarterRoadmap(status.projectRoot)
  await restartFileWatcher()
  return result
})

ipcMain.handle('workspace:importRoadmap', async () => {
  const status = await getWorkspaceStatus()
  if (!status.projectRoot || !mainWindow) {
    throw new Error('Choose a project folder before importing a roadmap.')
  }

  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [
      { name: 'Markdown', extensions: ['md', 'markdown'] },
      { name: 'All files', extensions: ['*'] },
    ],
  })

  if (result.canceled || result.filePaths.length === 0) {
    return { canceled: true, status }
  }

  const imported = importRoadmap(status.projectRoot, result.filePaths[0])
  await restartFileWatcher()
  return { canceled: false, ...imported }
})

ipcMain.handle('workspace:generateTracker', async () => {
  const status = await getWorkspaceStatus()
  const result = generateTrackerForWorkspace(status)
  await restartFileWatcher()
  return result
})

ipcMain.handle('tracker:previewRegenerate', async () => {
  const status = await getWorkspaceStatus()
  if (!status.projectRoot || !status.trackerPath) {
    return { success: false, error: 'Workspace is not configured.' }
  }
  const profile = readProfileForProject(status.projectRoot)
  const preview = previewTrackerRegenerate(status.projectRoot, status.trackerPath, profile)
  return { success: true, preview }
})

ipcMain.handle('tracker:commitRegenerate', async (_event, afterJson: string) => {
  const status = await getWorkspaceStatus()
  if (!status.trackerPath) {
    return { success: false, error: 'No active tracker path is configured yet.' }
  }
  try {
    const after = JSON.parse(afterJson) as TrackerState
    const result = commitTrackerRegenerate(status.trackerPath, after)
    if (!result.success) return result
    await restartFileWatcher()
    return { success: true, state: result.state }
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : String(err),
    }
  }
})

ipcMain.handle('owsso:listProjects', async () => {
  return listOwssoProjects()
})

ipcMain.handle('owsso:switchProject', async (_event, projectPath: string) => {
  const status = await switchOwssoProject(projectPath)
  await restartFileWatcher()
  return status
})

ipcMain.handle('git:commit-and-push', async () => {
  return commitAndPush()
})

// gtm-web-022: fetch funnel metrics from the Burnish app (Bearer-gated).
// Key + base URL come from .env (gitignored) so they never reach the
// renderer or the public source tree.
ipcMain.handle('gtm:fetch-metrics', async () => {
  return fetchGtmMetrics()
})

ipcMain.handle('appearance:syncWindowBg', async (_event, color: string) => {
  if (typeof color === 'string') {
    syncWindowChrome(color)
  }
})

// ─── App Lifecycle ───────────────────────────────────────────────────────────

function buildApplicationMenu(): void {
  if (process.platform === 'darwin') {
    const template: Electron.MenuItemConstructorOptions[] = [
      {
        label: app.name,
        submenu: [
          {
            label: `About ${app.name}`,
            click: () => {
              void dialog.showMessageBox({
                type: 'info',
                title: `About ${app.name}`,
                message: app.name,
                detail: `Version ${app.getVersion()}\nTracker-driven project orchestration for Owsso OS.`,
              })
            },
          },
          { type: 'separator' },
          { role: 'services' },
          { type: 'separator' },
          { role: 'hide' },
          { role: 'hideOthers' },
          { role: 'unhide' },
          { type: 'separator' },
          { role: 'quit' },
        ],
      },
      {
        label: 'Edit',
        submenu: [
          { role: 'undo' },
          { role: 'redo' },
          { type: 'separator' },
          { role: 'cut' },
          { role: 'copy' },
          { role: 'paste' },
          { role: 'selectAll' },
        ],
      },
      {
        label: 'View',
        submenu: [{ role: 'toggleDevTools' }, { role: 'reload' }],
      },
      {
        role: 'windowMenu',
      },
    ]
    Menu.setApplicationMenu(Menu.buildFromTemplate(template))
    app.setAboutPanelOptions({
      applicationName: app.name,
      applicationVersion: app.getVersion(),
      copyright: 'Owsso OS',
    })
    return
  }

  Menu.setApplicationMenu(null)
}

const isE2E = process.env.OWSSO_E2E === '1'
if (!isE2E) {
  const gotSingleInstanceLock = app.requestSingleInstanceLock()
  if (!gotSingleInstanceLock) {
    app.quit()
  } else {
    app.on('second-instance', () => {
      if (mainWindow) {
        if (mainWindow.isMinimized()) mainWindow.restore()
        mainWindow.focus()
      }
    })
  }
}

app.whenReady().then(async () => {
  ensureAppDataDirs()
  initStudioIpc()
  buildApplicationMenu()
  createWindow()
  await restartFileWatcher()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('before-quit', () => {
  stopFileWatcher()
  checkpointStudioDatabase()
  closeStudioDatabase()
})
