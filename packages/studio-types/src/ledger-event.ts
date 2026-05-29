import { z } from 'zod'

export const LedgerEventTypeSchema = z.enum([
  'invoice_created',
  'invoice_approved',
  'invoice_sent',
  'invoice_paid',
  'invoice_voided',
  'invoice_rejected',
  'payment_received',
  'correction',
  'fx_rate_updated',
])
export type LedgerEventType = z.infer<typeof LedgerEventTypeSchema>

/** Append-only ledger row — immutable after insert. */
export const LedgerEventSchema = z.object({
  id: z.string().uuid(),
  event_type: LedgerEventTypeSchema,
  client_id: z.string().uuid().nullable().optional(),
  invoice_id: z.string().uuid().nullable().optional(),
  project_id: z.string().uuid().nullable().optional(),
  amount: z.number().nullable().optional(),
  currency: z.enum(['USD', 'EGP']).nullable().optional(),
  metadata_json: z.string().nullable().optional(),
  is_demo: z.boolean().default(false),
  created_at: z.string().datetime(),
})
export type LedgerEvent = z.infer<typeof LedgerEventSchema>
