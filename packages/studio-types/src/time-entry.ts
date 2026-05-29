import { z } from 'zod'

export const TimeEntrySchema = z.object({
  id: z.string().uuid(),
  project_id: z.string().uuid(),
  /** Loose string — no FK; orphans allowed per R4-28. */
  task_id: z.string().nullable().optional(),
  client_id: z.string().uuid().nullable().optional(),
  started_at: z.string().datetime(),
  ended_at: z.string().datetime().nullable().optional(),
  duration_minutes: z.number().int().nonnegative().nullable().optional(),
  billable: z.boolean().default(true),
  source: z.enum(['timer', 'agent_estimate', 'manual']).default('timer'),
  notes: z.string().nullable().optional(),
  is_demo: z.boolean().default(false),
  created_at: z.string().datetime(),
})
export type TimeEntry = z.infer<typeof TimeEntrySchema>

export const TimeEntryCreateSchema = TimeEntrySchema.omit({
  id: true,
  created_at: true,
  ended_at: true,
  duration_minutes: true,
}).extend({
  ended_at: z.string().datetime().nullable().optional(),
  duration_minutes: z.number().int().nonnegative().nullable().optional(),
})
export type TimeEntryCreate = z.infer<typeof TimeEntryCreateSchema>
