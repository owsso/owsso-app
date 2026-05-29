import { ipcMain } from 'electron'
import type Database from 'better-sqlite3'
import { buildTodayPayload, isAgentKillSwitchActive } from '@owsso/studio-data'
import { getContextForProject, searchStudio } from '@owsso/studio-data'
import { studioWriteQueue } from './write-queue'
import { friendlyStudioError, studioErrorCode } from '../studio-errors'
import { StudioValidationError } from './utils'

function ok<T>(data: T) {
  return { ok: true as const, data }
}

function fail(error: unknown, code?: string) {
  const resolved =
    code ??
    (error instanceof StudioValidationError
      ? 'STUDIO_VALIDATION'
      : studioErrorCode(error))
  return { ok: false as const, error: friendlyStudioError(error), code: resolved }
}

export function registerStudioTodayIpc(
  db: Database.Database,
  emitStudioChanged: () => void
): void {
  ipcMain.handle('studio:today:getPayload', async (_e, args: { includeDemo?: boolean } = {}) => {
    try {
      return ok(buildTodayPayload(db, { includeDemo: args.includeDemo }))
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('studio:search:query', async (_e, args: { q: string; limit?: number; includeDemo?: boolean }) => {
    try {
      return ok(searchStudio(db, args))
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('studio:context:getForProject', async (_e, args: { projectId: string }) => {
    try {
      const ctx = getContextForProject(db, args.projectId)
      if (!ctx) return fail('Project not found', 'STUDIO_NOT_FOUND')
      return ok(ctx)
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('studio:agents:getKillSwitch', async () => {
    try {
      return ok({ active: isAgentKillSwitchActive(db) })
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('studio:agents:engageKillSwitch', async (_e, args: { active: boolean } = { active: true }) => {
    try {
      await studioWriteQueue(() => {
        const stmt = db.prepare(
          `INSERT INTO settings(key, value) VALUES(?, ?)
           ON CONFLICT(key) DO UPDATE SET value = excluded.value`
        )
        stmt.run('agent_kill_switch', args.active ? 'true' : 'false')
        stmt.run('agent_kill_switch_at', new Date().toISOString())
      })
      emitStudioChanged()
      return ok({ active: args.active })
    } catch (err) {
      return fail(err, 'STUDIO_BUSY')
    }
  })
}

export { isAgentKillSwitchActive } from '@owsso/studio-data'
