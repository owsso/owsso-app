import { app, BrowserWindow } from 'electron'
import fs from 'fs'
import path from 'path'

type SavedWindowState = {
  x?: number
  y?: number
  width: number
  height: number
  isMaximized?: boolean
}

const STATE_FILE = 'window-state.json'

function statePath(): string {
  return path.join(app.getPath('userData'), STATE_FILE)
}

export function loadWindowState(defaults: SavedWindowState): SavedWindowState {
  try {
    const raw = fs.readFileSync(statePath(), 'utf-8')
    const parsed = JSON.parse(raw) as SavedWindowState
    if (typeof parsed.width === 'number' && typeof parsed.height === 'number') {
      return { ...defaults, ...parsed }
    }
  } catch {
    // first run or corrupt file
  }
  return defaults
}

export function trackWindowState(win: BrowserWindow): void {
  let saveTimer: ReturnType<typeof setTimeout> | null = null

  const persist = () => {
    if (saveTimer) clearTimeout(saveTimer)
    saveTimer = setTimeout(() => {
      if (win.isDestroyed()) return
      const bounds = win.getBounds()
      const payload: SavedWindowState = {
        x: bounds.x,
        y: bounds.y,
        width: bounds.width,
        height: bounds.height,
        isMaximized: win.isMaximized(),
      }
      try {
        fs.writeFileSync(statePath(), JSON.stringify(payload, null, 2), 'utf-8')
      } catch {
        // ignore write failures
      }
    }, 400)
  }

  win.on('resize', persist)
  win.on('move', persist)
  win.on('maximize', persist)
  win.on('unmaximize', persist)
}
