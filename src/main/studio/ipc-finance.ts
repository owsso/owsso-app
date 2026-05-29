import { ipcMain } from 'electron'
import type Database from 'better-sqlite3'
import { studioWriteQueue } from './write-queue'
import { friendlyStudioError, studioErrorCode } from '../studio-errors'
import {
  createInvoice,
  getInvoice,
  listInvoices,
  transitionInvoice,
  updateInvoice,
} from './invoices-service'
import { assertLedgerImmutable, listLedgerEvents } from './ledger-service'
import { getFinanceSettings, getFinanceSummary, updateFxRate } from './finance-service'
import {
  approveInvoiceWithPdf,
  getClientLastSendChannel,
  markInvoicePaid,
  sendInvoiceNotification,
} from './invoice-send-service'
import { exportStudioSnapshot } from './snapshot-export'
import {
  StudioLedgerImmutableError,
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
    (error instanceof StudioLedgerImmutableError
      ? 'STUDIO_LEDGER_IMMUTABLE'
      : error instanceof StudioLockedError
        ? 'STUDIO_LOCKED'
        : error instanceof StudioNotFoundError
          ? 'STUDIO_NOT_FOUND'
          : error instanceof StudioValidationError
            ? 'STUDIO_VALIDATION'
            : studioErrorCode(error))
  return { ok: false as const, error: friendlyStudioError(error), code: resolved }
}

export function registerStudioFinanceIpc(
  db: Database.Database,
  emitStudioChanged: () => void
): void {
  ipcMain.handle(
    'studio:invoices:list',
    async (
      _e,
      args: { status?: string; createdBy?: string; clientId?: string; includeDemo?: boolean; limit?: number } = {}
    ) => {
      try {
        return ok(listInvoices(db, args))
      } catch (err) {
        return fail(err)
      }
    }
  )

  ipcMain.handle('studio:invoices:get', async (_e, args: { id: string }) => {
    try {
      return ok(getInvoice(db, args.id))
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('studio:invoices:create', async (_e, args: unknown) => {
    try {
      const data = await studioWriteQueue(() => createInvoice(db, args))
      emitStudioChanged()
      return ok(data)
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('studio:invoices:update', async (_e, args: unknown) => {
    try {
      const data = await studioWriteQueue(() => updateInvoice(db, args))
      emitStudioChanged()
      return ok(data)
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('studio:invoices:transition', async (_e, args: unknown) => {
    try {
      const data = await studioWriteQueue(() => transitionInvoice(db, args))
      emitStudioChanged()
      return ok(data)
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle(
    'studio:ledger:list',
    async (
      _e,
      args: { clientId?: string; invoiceId?: string; includeDemo?: boolean; limit?: number } = {}
    ) => {
      try {
        return ok(listLedgerEvents(db, args))
      } catch (err) {
        return fail(err)
      }
    }
  )

  ipcMain.handle('studio:ledger:assertImmutable', async (_e, args: { id: string; mutate: 'update' | 'delete' }) => {
    try {
      assertLedgerImmutable(db, args.id, args.mutate)
      return ok({ immutable: true })
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('studio:finance:getSettings', async () => {
    try {
      return ok(getFinanceSettings(db))
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('studio:finance:getSummary', async (_e, args: { includeDemo?: boolean } = {}) => {
    try {
      return ok(getFinanceSummary(db, args.includeDemo ?? false))
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('studio:finance:updateFxRate', async (_e, args: { rate: number }) => {
    try {
      const data = await studioWriteQueue(() => updateFxRate(db, args.rate))
      emitStudioChanged()
      return ok(data)
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('studio:invoices:approveWithPdf', async (_e, args: { id: string; expected_updated_at: string }) => {
    try {
      const data = await studioWriteQueue(() => approveInvoiceWithPdf(db, args))
      emitStudioChanged()
      return ok(data)
    } catch (err) {
      return fail(err, studioErrorCode(err))
    }
  })

  ipcMain.handle(
    'studio:invoices:send',
    async (
      _e,
      args: { invoiceId: string; expected_updated_at: string; channel?: 'email' | 'whatsapp' | null }
    ) => {
      try {
        const data = await studioWriteQueue(() => sendInvoiceNotification(db, args))
        emitStudioChanged()
        return ok(data)
      } catch (err) {
        return fail(err, studioErrorCode(err))
      }
    }
  )

  ipcMain.handle('studio:invoices:markPaid', async (_e, args: { id: string; expected_updated_at: string }) => {
    try {
      const data = await studioWriteQueue(() => markInvoicePaid(db, args))
      emitStudioChanged()
      return ok(data)
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('studio:invoices:getSendChannel', async (_e, args: { clientId: string }) => {
    try {
      return ok({ channel: getClientLastSendChannel(db, args.clientId) })
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('studio:export:snapshot', async (_e, args: { verbosePii?: boolean } = {}) => {
    try {
      return ok(exportStudioSnapshot(db, args.verbosePii ?? false))
    } catch (err) {
      return fail(err)
    }
  })
}
