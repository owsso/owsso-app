import { z } from 'zod'

export const RetainerStatusSchema = z.enum(['active', 'paused', 'closed'])
export type RetainerStatus = z.infer<typeof RetainerStatusSchema>

export const RetainerSchema = z.object({
  id: z.string().uuid(),
  client_id: z.string().uuid(),
  project_id: z.string().uuid().nullable().optional(),
  name: z.string().min(1),
  hours_cap: z.number().positive().nullable().optional(),
  amount_cap: z.number().positive().nullable().optional(),
  currency: z.enum(['USD', 'EGP']).default('USD'),
  period_start: z.string().datetime().nullable().optional(),
  period_end: z.string().datetime().nullable().optional(),
  status: RetainerStatusSchema.default('active'),
  is_demo: z.boolean().default(false),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
})
export type Retainer = z.infer<typeof RetainerSchema>

export const RetainerCreateSchema = RetainerSchema.omit({
  id: true,
  created_at: true,
  updated_at: true,
})
export type RetainerCreate = z.infer<typeof RetainerCreateSchema>
