import { z } from 'zod'

/** Project FSM — studio cockpit project lifecycle. */
export const ProjectFsmStatusSchema = z.enum(['lead', 'active', 'paused', 'done', 'today_pinned'])
export type ProjectFsmStatus = z.infer<typeof ProjectFsmStatusSchema>

/** Invoice lifecycle: draft → approved → sent → paid; rejected persists for audit. */
export const InvoiceStatusSchema = z.enum(['draft', 'approved', 'sent', 'paid', 'void', 'rejected'])
export type InvoiceStatus = z.infer<typeof InvoiceStatusSchema>

export const SendChannelSchema = z.enum(['email', 'whatsapp'])
export type SendChannel = z.infer<typeof SendChannelSchema>

export const InvoiceCreatedBySchema = z.enum(['human', 'agent'])
export type InvoiceCreatedBy = z.infer<typeof InvoiceCreatedBySchema>

/** Valid invoice status transitions for UI/MCP guards. */
export const INVOICE_TRANSITIONS: Record<InvoiceStatus, readonly InvoiceStatus[]> = {
  draft: ['approved', 'rejected', 'void'],
  approved: ['sent', 'void'],
  sent: ['paid', 'void'],
  paid: [],
  void: [],
  rejected: [],
} as const

export function canTransitionInvoice(from: InvoiceStatus, to: InvoiceStatus): boolean {
  return INVOICE_TRANSITIONS[from].includes(to)
}
