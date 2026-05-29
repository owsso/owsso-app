import { ipcMain } from 'electron'
import type Database from 'better-sqlite3'
import { getRetainerBurnById } from '@owsso/studio-data'
import { studioWriteQueue } from './write-queue'
import { friendlyStudioError, studioErrorCode } from '../studio-errors'
import {
  createTimeEntry,
  getActiveTimer,
  listTimeEntries,
  startTimer,
  stopTimer,
} from './time-entries-service'
import {
  StudioNotFoundError,
  StudioProjectReadonlyError,
  StudioTimerAlreadyRunningError,
  StudioTimerNotActiveError,
  StudioValidationError,
} from './utils'

function ok<T>(data: T) {
  return { ok: true as const, data }
}

function fail(error: unknown, code?: string) {
  const resolved =
    code ??
    (error instanceof StudioTimerNotActiveError
      ? 'STUDIO_TIMER_NOT_ACTIVE'
      : error instanceof StudioTimerAlreadyRunningError
        ? 'STUDIO_TIMER_ALREADY_RUNNING'
        : error instanceof StudioProjectReadonlyError
          ? 'STUDIO_PROJECT_READONLY'
          : error instanceof StudioNotFoundError
            ? 'STUDIO_NOT_FOUND'
            : error instanceof StudioValidationError
              ? 'STUDIO_VALIDATION'
              : studioErrorCode(error))
  return { ok: false as const, error: friendlyStudioError(error), code: resolved }
}

export function registerStudioTimeIpc(
  db: Database.Database,
  emitStudioChanged: () => void
): void {
  ipcMain.handle('studio:timeEntries:list', async (_e, args: { projectId?: string; taskId?: string; includeDemo?: boolean; limit?: number } = {}) => {
    try {
      return ok(listTimeEntries(db, args))
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('studio:timeEntries:create', async (_e, args: unknown) => {
    try {
      const data = await studioWriteQueue(() => createTimeEntry(db, args))
      emitStudioChanged()
      return ok(data)
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('studio:timer:getActive', async () => {
    try {
      return ok(getActiveTimer(db))
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle(
    'studio:timer:start',
    async (_e, args: { projectId: string; taskId?: string | null; billable?: boolean }) => {
      try {
        const data = await studioWriteQueue(() =>
          startTimer(db, {
            projectId: args.projectId,
            taskId: args.taskId,
            billable: args.billable,
          })
        )
        emitStudioChanged()
        return ok(data)
      } catch (err) {
        return fail(err)
      }
    }
  )

  ipcMain.handle('studio:timer:stop', async () => {
    try {
      const data = await studioWriteQueue(() => stopTimer(db))
      emitStudioChanged()
      return ok(data)
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('studio:retainers:getBurn', async (_e, args: { id: string; includeDemo?: boolean }) => {
    try {
      const burn = getRetainerBurnById(db, args.id, args.includeDemo ?? true)
      if (!burn) return fail('Retainer not found', 'STUDIO_NOT_FOUND')
      return ok(burn)
    } catch (err) {
      return fail(err)
    }
  })
}
