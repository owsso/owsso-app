import { ipcMain, BrowserWindow } from 'electron'
import { friendlyStudioError } from '../studio-errors'
import { exportDiagnostics } from '../diagnostics'
import { openStudioDatabase, getStudioDbPath, STUDIO_SCHEMA_VERSION } from './database'
import { runStudioMigrations } from './migrations'
import { studioWriteQueue } from './write-queue'
import { getProjectsRootStatus, chooseProjectsRootPath, setProjectsRootPath } from './projects-root'
import { ensureStudioDemoSeed } from './seed'
import { mapClientRow, mapProjectRow } from './mappers'
import { registerStudioCrudIpc } from './ipc-crud'
import { registerStudioTodayIpc } from './ipc-today'
import { registerStudioTimeIpc } from './ipc-time'
import { registerStudioFinanceIpc } from './ipc-finance'
import {
  createStudioDatabaseBackup,
  listStudioDatabaseBackups,
  restoreStudioDatabaseBackup,
} from './backup-service'
import { registerStudioE2eIpc } from './e2e-ipc'

function ok<T>(data: T) {
  return { ok: true as const, data }
}

function fail(error: unknown, code?: string) {
  return { ok: false as const, error: friendlyStudioError(error), code }
}

export function initStudioIpc(): void {
  if (process.env.OWSSO_E2E === '1') {
    registerStudioE2eIpc()
    return
  }

  const db = openStudioDatabase()
  runStudioMigrations(db)

  void ensureStudioDemoSeed(getProjectsRootStatus().path).catch((err) => {
    console.warn('Studio demo seed skipped:', err)
  })

  ipcMain.handle('studio:getStatus', async () => {
    try {
      const root = getProjectsRootStatus()
      const demoCount = (
        db.prepare('SELECT COUNT(*) AS c FROM projects WHERE is_demo = 1').get() as { c: number }
      ).c
      return ok({
        schemaVersion: STUDIO_SCHEMA_VERSION,
        dbPath: getStudioDbPath(),
        projectsRootValid: root.valid,
        projectsRoot: root.path,
        demoCount,
      })
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('studio:clients:list', async (_e, args: { lifecycleStage?: string; includeDemo?: boolean } = {}) => {
    try {
      let sql = 'SELECT * FROM clients WHERE 1=1'
      const params: unknown[] = []
      if (args.lifecycleStage) {
        sql += ' AND lifecycle_stage = ?'
        params.push(args.lifecycleStage)
      }
      if (!args.includeDemo) {
        sql += ' AND is_demo = 0'
      }
      sql += ' ORDER BY name'
      const rows = db.prepare(sql).all(...params)
      return ok(rows.map((r) => mapClientRow(r as Parameters<typeof mapClientRow>[0])))
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('studio:clients:get', async (_e, args: { id: string }) => {
    try {
      const row = db.prepare('SELECT * FROM clients WHERE id = ?').get(args.id)
      if (!row) return fail('Client not found', 'STUDIO_NOT_FOUND')
      return ok(mapClientRow(row as Parameters<typeof mapClientRow>[0]))
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('studio:projects:list', async (_e, args: { clientId?: string; includeDemo?: boolean; status?: string } = {}) => {
    try {
      let sql = 'SELECT * FROM projects WHERE 1=1'
      const params: unknown[] = []
      if (args.clientId) {
        sql += ' AND client_id = ?'
        params.push(args.clientId)
      }
      if (args.status) {
        sql += ' AND status = ?'
        params.push(args.status)
      }
      if (!args.includeDemo) {
        sql += ' AND is_demo = 0'
      }
      sql += ' ORDER BY name'
      const rows = db.prepare(sql).all(...params)
      return ok(rows.map((r) => mapProjectRow(r as Parameters<typeof mapProjectRow>[0])))
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('studio:projects:get', async (_e, args: { id: string }) => {
    try {
      const row = db.prepare('SELECT * FROM projects WHERE id = ?').get(args.id)
      if (!row) return fail('Project not found', 'STUDIO_NOT_FOUND')
      return ok(mapProjectRow(row as Parameters<typeof mapProjectRow>[0]))
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('studio:taskIndex:query', async (_e, args: { projectIds?: string[]; status?: string; limit?: number } = {}) => {
    try {
      let sql = 'SELECT * FROM task_index WHERE 1=1'
      const params: unknown[] = []
      if (args.projectIds?.length) {
        sql += ` AND project_id IN (${args.projectIds.map(() => '?').join(',')})`
        params.push(...args.projectIds)
      }
      if (args.status) {
        sql += ' AND status = ?'
        params.push(args.status)
      }
      sql += ' ORDER BY updated_at DESC'
      if (args.limit) {
        sql += ' LIMIT ?'
        params.push(args.limit)
      }
      return ok(db.prepare(sql).all(...params))
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('studio:settings:get', async (_e, args: { keys?: string[] } = {}) => {
    try {
      if (args.keys?.length) {
        const rows = args.keys.map((key) => {
          const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as { value: string } | undefined
          return [key, row?.value ?? null] as const
        })
        return ok(Object.fromEntries(rows))
      }
      const all = db.prepare('SELECT key, value FROM settings').all() as { key: string; value: string }[]
      return ok(Object.fromEntries(all.map((r) => [r.key, r.value])))
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('studio:settings:set', async (_e, args: { patch: Record<string, string> }) => {
    try {
      await studioWriteQueue(() => {
        const stmt = db.prepare(
          `INSERT INTO settings(key, value) VALUES(?, ?)
           ON CONFLICT(key) DO UPDATE SET value = excluded.value`
        )
        for (const [key, value] of Object.entries(args.patch)) {
          stmt.run(key, value)
        }
      })
      return ok({ ok: true })
    } catch (err) {
      return fail(err, 'STUDIO_BUSY')
    }
  })

  ipcMain.handle('studio:diagnostics:export', async (_e, args: { verbosePii?: boolean } = {}) => {
    try {
      const zipPath = await exportDiagnostics({ verbosePii: args.verbosePii })
      return ok({ zipPath })
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('studio:projectsRoot:get', async () => {
    try {
      return ok(getProjectsRootStatus())
    } catch (err) {
      return fail(err, 'STUDIO_PROJECTS_ROOT_INVALID')
    }
  })

  ipcMain.handle('studio:projectsRoot:choose', async () => {
    try {
      const result = await chooseProjectsRootPath()
      emitStudioChanged()
      return ok(result)
    } catch (err) {
      return fail(err, 'STUDIO_PROJECTS_ROOT_INVALID')
    }
  })

  ipcMain.handle('studio:projectsRoot:set', async (_e, args: { path: string }) => {
    try {
      const status = setProjectsRootPath(args.path)
      emitStudioChanged()
      return ok(status)
    } catch (err) {
      return fail(err, 'STUDIO_PROJECTS_ROOT_INVALID')
    }
  })

  const emitStudioChanged = () => {
    for (const win of BrowserWindow.getAllWindows()) {
      win.webContents.send('studio:changed', {
        tables: ['clients', 'projects', 'settings', 'retainers', 'timeline', 'time_entries', 'invoices', 'ledger_events'],
      })
    }
  }

  registerStudioCrudIpc(db, emitStudioChanged)
  registerStudioTodayIpc(db, emitStudioChanged)
  registerStudioTimeIpc(db, emitStudioChanged)
  registerStudioFinanceIpc(db, emitStudioChanged)

  ipcMain.handle('studio:seed:demo', async () => {
    try {
      const root = getProjectsRootStatus()
      const result = await ensureStudioDemoSeed(root.path, { force: true })
      emitStudioChanged()
      return ok(result)
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('studio:backup:create', async (_e, args: { label?: string } = {}) => {
    try {
      const result = await createStudioDatabaseBackup(args.label ?? 'manual')
      if (!result.integrity.ok) {
        return fail(`Backup integrity check failed: ${result.integrity.error}`, 'STUDIO_BACKUP_INTEGRITY')
      }
      return ok(result)
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('studio:backup:restore', async (_e, args: { path: string }) => {
    try {
      const result = await restoreStudioDatabaseBackup(args.path)
      if (!result.integrity.ok) {
        return fail(`Restored database failed integrity check: ${result.integrity.error}`, 'STUDIO_BACKUP_INTEGRITY')
      }
      emitStudioChanged()
      return ok(result)
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('studio:backup:list', async () => {
    try {
      return ok(listStudioDatabaseBackups())
    } catch (err) {
      return fail(err)
    }
  })
}
