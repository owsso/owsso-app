import type Database from 'better-sqlite3'
import { shell } from 'electron'
import type { Invoice, SendChannel } from '@owsso/studio-types'
import { buildSendNotificationUri } from '@owsso/studio-data'
import { getProjectsRootStatus } from './projects-root'
import { getFinanceSettings } from './finance-service'
import { getInvoice, transitionInvoice } from './invoices-service'
import {
  generateInvoicePdfBuffer,
  writeDriveInvoicePdf,
  writeLocalInvoicePdf,
} from './invoice-pdf'
import type { InvoiceTemplateData } from './invoice-template'
import { getClientSendChannel, resolveSendChannel, setClientSendChannel } from './channel-memory'
import { StudioNotFoundError, StudioValidationError } from './utils'

export class StudioPdfStorageError extends Error {
  constructor(message = 'STUDIO_PDF_STORAGE') {
    super(message)
    this.name = 'StudioPdfStorageError'
  }
}

export class StudioNotificationError extends Error {
  constructor(message = 'STUDIO_NOTIFICATION') {
    super(message)
    this.name = 'StudioNotificationError'
  }
}

function loadClient(db: Database.Database, clientId: string) {
  const row = db.prepare('SELECT id, name, email, phone FROM clients WHERE id = ?').get(clientId) as
    | { id: string; name: string; email: string | null; phone: string | null }
    | undefined
  if (!row) throw new StudioNotFoundError('Client not found')
  return row
}

function toTemplateData(
  invoice: Invoice & { client_name?: string },
  legal: ReturnType<typeof getFinanceSettings>
): InvoiceTemplateData {
  return {
    number: invoice.number,
    status: invoice.status,
    issued_at: invoice.issued_at ?? null,
    client_name: invoice.client_name ?? 'Client',
    legal_entity_name: legal.legal_entity_name ?? 'Owsso Studio',
    legal_entity_trn: legal.legal_entity_trn,
    currency: invoice.currency,
    subtotal: invoice.subtotal,
    tax_total: invoice.tax_total,
    total: invoice.total,
    tax_rate: invoice.tax_rate ?? null,
    lines: invoice.lines,
    notes: invoice.notes ?? null,
  }
}

export async function generateAndStoreInvoicePdf(
  db: Database.Database,
  invoiceId: string,
  deps?: { writeLocal?: (number: string, buffer: Buffer) => string; writeDrive?: (root: string, number: string, buffer: Buffer) => string; generateBuffer?: (data: InvoiceTemplateData) => Promise<Buffer> }
): Promise<{ localPath: string; drivePath: string | null }> {
  const invoice = getInvoice(db, invoiceId)
  if (!['approved', 'sent', 'paid'].includes(invoice.status)) {
    throw new StudioValidationError('PDF can only be generated for approved invoices.')
  }
  const legal = getFinanceSettings(db)
  const buffer = deps?.generateBuffer
    ? await deps.generateBuffer(toTemplateData(invoice, legal))
    : await generateInvoicePdfBuffer(toTemplateData(invoice, legal))
  let localPath: string
  try {
    localPath = deps?.writeLocal
      ? deps.writeLocal(invoice.number, buffer)
      : writeLocalInvoicePdf(invoice.number, buffer)
  } catch {
    throw new StudioPdfStorageError('STUDIO_PDF_LOCAL_FAILED')
  }

  let drivePath: string | null = null
  const root = getProjectsRootStatus()
  if (root.valid && root.path) {
    try {
      drivePath = deps?.writeDrive
        ? deps.writeDrive(root.path, invoice.number, buffer)
        : writeDriveInvoicePdf(root.path, invoice.number, buffer)
    } catch {
      throw new StudioPdfStorageError('STUDIO_PDF_DRIVE_FAILED')
    }
  }
  return { localPath, drivePath }
}

export async function approveInvoiceWithPdf(
  db: Database.Database,
  args: { id: string; expected_updated_at: string }
): Promise<{ invoice: Invoice & { client_name?: string }; pdf: { localPath: string; drivePath: string | null } }> {
  const invoice = transitionInvoice(db, { ...args, to: 'approved' })
  const pdf = await generateAndStoreInvoicePdf(db, invoice.id)
  return { invoice, pdf }
}

export async function sendInvoiceNotification(
  db: Database.Database,
  args: {
    invoiceId: string
    channel?: SendChannel | null
    expected_updated_at: string
    openExternal?: (uri: string) => Promise<void>
    pdfDeps?: Parameters<typeof generateAndStoreInvoicePdf>[2]
  }
): Promise<{
  invoice: Invoice & { client_name?: string }
  channel: SendChannel
  uri: string
  pdf: { localPath: string; drivePath: string | null }
}> {
  const invoice = getInvoice(db, args.invoiceId)
  if (invoice.status !== 'approved') {
    throw new StudioValidationError('Only approved invoices can be sent.')
  }
  if (invoice.updated_at !== args.expected_updated_at) {
    throw new StudioValidationError('STUDIO_LOCKED')
  }

  const client = loadClient(db, invoice.client_id)
  const channel = resolveSendChannel(db, invoice.client_id, client, args.channel ?? null)
  const pdf = await generateAndStoreInvoicePdf(db, invoice.id, args.pdfDeps)

  const subject = `Invoice ${invoice.number} — ${client.name}`
  const body = `Hi ${client.name},\n\nPlease find invoice ${invoice.number} for ${invoice.currency} ${invoice.total.toFixed(2)}.\n\nPDF saved at:\n${pdf.localPath}${pdf.drivePath ? `\nDrive copy:\n${pdf.drivePath}` : ''}\n\nThank you.`

  let uri: string
  try {
    uri = buildSendNotificationUri(channel, client, { subject, body })
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    if (msg.includes('INVALID_EMAIL')) throw new StudioNotificationError('STUDIO_INVALID_EMAIL')
    if (msg.includes('NO_EMAIL')) throw new StudioNotificationError('STUDIO_CLIENT_NO_EMAIL')
    if (msg.includes('NO_PHONE') || msg.includes('INVALID_PHONE')) {
      throw new StudioNotificationError('STUDIO_CLIENT_NO_PHONE')
    }
    throw new StudioNotificationError(msg)
  }

  const open = args.openExternal ?? ((u: string) => shell.openExternal(u))
  await open(uri)

  setClientSendChannel(db, invoice.client_id, channel)
  const sent = transitionInvoice(db, {
    id: invoice.id,
    expected_updated_at: invoice.updated_at,
    to: 'sent',
  })

  return { invoice: sent, channel, uri, pdf }
}

export function markInvoicePaid(
  db: Database.Database,
  args: { id: string; expected_updated_at: string }
): { invoice: Invoice & { client_name?: string }; celebrate: boolean } {
  const invoice = transitionInvoice(db, { ...args, to: 'paid' })
  return { invoice, celebrate: true }
}

export function getClientLastSendChannel(db: Database.Database, clientId: string): SendChannel | null {
  return getClientSendChannel(db, clientId)
}
