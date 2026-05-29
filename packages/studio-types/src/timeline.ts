import { z } from 'zod'

export const TimelineEventTypeSchema = z.enum([
  'project',
  'invoice',
  'note',
  'lifecycle',
  'retainer',
])
export type TimelineEventType = z.infer<typeof TimelineEventTypeSchema>

export const TimelineEventSchema = z.object({
  id: z.string().uuid(),
  client_id: z.string().uuid(),
  event_type: TimelineEventTypeSchema,
  title: z.string().min(1),
  body: z.string().nullable().optional(),
  occurred_at: z.string().datetime(),
  meta_json: z.string().nullable().optional(),
  is_demo: z.boolean().default(false),
  created_at: z.string().datetime(),
})
export type TimelineEvent = z.infer<typeof TimelineEventSchema>
