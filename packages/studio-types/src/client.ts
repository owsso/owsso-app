import { z } from 'zod'
import { LifecycleStageSchema } from './lifecycle.js'

export const ClientSchema = z.object({
  id: z.string().uuid(),
  slug: z.string().min(1),
  name: z.string().min(1),
  name_ar: z.string().optional(),
  lifecycle_stage: LifecycleStageSchema.default('lead'),
  tax_rate: z.number().min(0).max(1).nullable().optional(),
  currency: z.enum(['USD', 'EGP']).default('USD'),
  is_demo: z.boolean().default(false),
  email: z.string().email().nullable().optional(),
  phone: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
})
export type Client = z.infer<typeof ClientSchema>

export const ClientCreateSchema = ClientSchema.omit({
  id: true,
  created_at: true,
  updated_at: true,
}).extend({
  slug: z.string().min(1).optional(),
})
export type ClientCreate = z.infer<typeof ClientCreateSchema>

export const ClientUpdateSchema = z.object({
  id: z.string().uuid(),
  expected_updated_at: z.string().datetime(),
  patch: ClientSchema.omit({
    id: true,
    created_at: true,
    updated_at: true,
    slug: true,
  })
    .partial()
    .extend({
      slug: z.string().min(1).optional(),
    }),
})
export type ClientUpdate = z.infer<typeof ClientUpdateSchema>
