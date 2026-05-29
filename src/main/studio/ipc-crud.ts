import { ipcMain } from 'electron'
import type Database from 'better-sqlite3'
import { studioWriteQueue } from './write-queue'
import { getProjectsRootStatus } from './projects-root'
import { friendlyStudioError, studioErrorCode } from '../studio-errors'
import { mapClientRow, mapProjectRow } from './mappers'
import { createClient, updateClient, deleteClient, purgeDemoData } from './clients-service'
import {
  createProject,
  updateProject,
  deleteProject,
  refreshProjectFolder,
} from './projects-service'
import { listClientTimeline, listTimelineMonths } from './timeline-service'
import { listRetainers, createRetainer } from './retainers-service'
import {
  StudioClientHasProjectsError,
  StudioLockedError,
  StudioNotFoundError,
  StudioValidationError,
} from './utils'

function ok<T>(data: T) {
  return { ok: true as const, data }
}

function fail(error: unknown, code?: string) {
  const resolved =
    code ??
    (error instanceof StudioNotFoundError
      ? 'STUDIO_NOT_FOUND'
      : error instanceof StudioLockedError
        ? 'STUDIO_LOCKED'
        : error instanceof StudioValidationError
          ? 'STUDIO_VALIDATION'
          : error instanceof StudioClientHasProjectsError
            ? 'STUDIO_CLIENT_HAS_OPEN_PROJECTS'
            : studioErrorCode(error))
  return { ok: false as const, error: friendlyStudioError(error), code: resolved }
}

export function registerStudioCrudIpc(
  db: Database.Database,
  emitStudioChanged: () => void
): void {
  ipcMain.handle('studio:clients:create', async (_e, args: unknown) => {
    try {
      const data = await studioWriteQueue(() => createClient(db, args))
      emitStudioChanged()
      return ok(data)
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('studio:clients:update', async (_e, args: unknown) => {
    try {
      const data = await studioWriteQueue(() => updateClient(db, args))
      emitStudioChanged()
      return ok(data)
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('studio:clients:delete', async (_e, args: { id: string }) => {
    try {
      const data = await studioWriteQueue(() => deleteClient(db, args.id))
      emitStudioChanged()
      return ok(data)
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('studio:clients:purgeDemo', async () => {
    try {
      const data = await studioWriteQueue(() => purgeDemoData(db))
      emitStudioChanged()
      return ok(data)
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle(
    'studio:clients:timeline',
    async (
      _e,
      args: {
        clientId: string
        types?: string[]
        includeDemo?: boolean
        month?: string
        limit?: number
        offset?: number
      }
    ) => {
      try {
        const events = listClientTimeline(db, {
          clientId: args.clientId,
          types: args.types,
          includeDemo: args.includeDemo,
          month: args.month,
          limit: args.limit,
          offset: args.offset,
        })
        if (!events) return fail('Client not found', 'STUDIO_NOT_FOUND')
        return ok(events)
      } catch (err) {
        return fail(err)
      }
    }
  )

  ipcMain.handle(
    'studio:clients:timelineMonths',
    async (_e, args: { clientId: string; includeDemo?: boolean }) => {
      try {
        const client = db.prepare('SELECT id FROM clients WHERE id = ?').get(args.clientId)
        if (!client) return fail('Client not found', 'STUDIO_NOT_FOUND')
        return ok(listTimelineMonths(db, args.clientId, args.includeDemo ?? true))
      } catch (err) {
        return fail(err)
      }
    }
  )

  ipcMain.handle('studio:projects:create', async (_e, args: unknown) => {
    try {
      const root = getProjectsRootStatus()
      const data = await studioWriteQueue(() => createProject(db, args, root.path))
      emitStudioChanged()
      return ok(data)
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('studio:projects:update', async (_e, args: unknown) => {
    try {
      const root = getProjectsRootStatus()
      const data = await studioWriteQueue(() => updateProject(db, args, root.path))
      emitStudioChanged()
      return ok(data)
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('studio:projects:delete', async (_e, args: { id: string }) => {
    try {
      const data = await studioWriteQueue(() => deleteProject(db, args.id))
      emitStudioChanged()
      return ok(data)
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('studio:projects:refreshFolder', async (_e, args: { id: string }) => {
    try {
      const root = getProjectsRootStatus()
      const data = await studioWriteQueue(() => refreshProjectFolder(db, args.id, root.path))
      emitStudioChanged()
      return ok(data)
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('studio:retainers:list', async (_e, args: { clientId?: string; includeDemo?: boolean } = {}) => {
    try {
      return ok(listRetainers(db, args))
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('studio:retainers:create', async (_e, args: unknown) => {
    try {
      const data = await studioWriteQueue(() => createRetainer(db, args))
      emitStudioChanged()
      return ok(data)
    } catch (err) {
      return fail(err)
    }
  })
}

export { mapClientRow, mapProjectRow }
