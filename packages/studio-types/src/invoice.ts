import { z } from 'zod'
import { InvoiceCreatedBySchema, InvoiceStatusSchema } from './fsm.js'

export const InvoiceLineSchema = z.object({
  id: z.string().uuid(),
  description: z.string().min(1),
  quantity: z.number().positive(),
  unit_price: z.number(),
  tax_rate: z.number().min(0).max(1).nullable().optional(),
  currency: z.enum(['USD', 'EGP']),
})
export type InvoiceLine = z.infer<typeof InvoiceLineSchema>

export const InvoiceSchema = z.object({
  id: z.string().uuid(),
  client_id: z.string().uuid(),
  project_id: z.string().uuid().nullable().optional(),
  number: z.string().min(1),
  status: InvoiceStatusSchema,
  created_by: InvoiceCreatedBySchema.default('human'),
  currency: z.enum(['USD', 'EGP']),
  tax_rate: z.number().min(0).max(1).nullable().optional(),
  lines: z.array(InvoiceLineSchema).min(1),
  subtotal: z.number(),
  tax_total: z.number(),
  total: z.number(),
  notes: z.string().nullable().optional(),
  rejection_reason: z.string().nullable().optional(),
  correction_of: z.string().uuid().nullable().optional(),
  is_demo: z.boolean().default(false),
  issued_at: z.string().datetime().nullable().optional(),
  sent_at: z.string().datetime().nullable().optional(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
})
export type Invoice = z.infer<typeof InvoiceSchema>

export const InvoiceLineInputSchema = InvoiceLineSchema.omit({ id: true, currency: true }).extend({
  id: z.string().uuid().optional(),
  currency: z.enum(['USD', 'EGP']).optional(),
})
export type InvoiceLineInput = z.infer<typeof InvoiceLineInputSchema>

export const InvoiceCreateSchema = z.object({
  client_id: z.string().uuid(),
  project_id: z.string().uuid().nullable().optional(),
  currency: z.enum(['USD', 'EGP']),
  created_by: InvoiceCreatedBySchema.default('human'),
  tax_rate: z.number().min(0).max(1).nullable().optional(),
  lines: z.array(InvoiceLineInputSchema).min(1),
  notes: z.string().nullable().optional(),
  is_demo: z.boolean().optional(),
})
export type InvoiceCreate = z.infer<typeof InvoiceCreateSchema>

export const InvoiceUpdateSchema = z.object({
  id: z.string().uuid(),
  expected_updated_at: z.string().datetime(),
  patch: z.object({
    lines: z.array(InvoiceLineInputSchema).min(1).optional(),
    tax_rate: z.number().min(0).max(1).nullable().optional(),
    notes: z.string().nullable().optional(),
    currency: z.enum(['USD', 'EGP']).optional(),
  }),
})
export type InvoiceUpdate = z.infer<typeof InvoiceUpdateSchema>

export const InvoiceTransitionSchema = z.object({
  id: z.string().uuid(),
  expected_updated_at: z.string().datetime(),
  to: InvoiceStatusSchema,
  rejection_reason: z.string().min(1).optional(),
})
export type InvoiceTransition = z.infer<typeof InvoiceTransitionSchema>
