import { z } from 'zod'

export const FocusTaskSchema = z.object({
  project_id: z.string().uuid(),
  project_name: z.string(),
  client_id: z.string().uuid().nullable(),
  client_name: z.string().nullable(),
  task_id: z.string(),
  milestone_id: z.string(),
  label: z.string(),
  status: z.string(),
  due_date: z.string().datetime().nullable(),
  pinned: z.boolean(),
})
export type FocusTask = z.infer<typeof FocusTaskSchema>

export const AgentQueueItemSchema = z.object({
  project_id: z.string().uuid(),
  project_name: z.string(),
  task_id: z.string(),
  label: z.string(),
  status: z.string(),
  queue_reason: z.enum(['blocked', 'waiting']),
})
export type AgentQueueItem = z.infer<typeof AgentQueueItemSchema>

export const RetainerBurnSnippetSchema = z.object({
  retainer_id: z.string().uuid(),
  client_id: z.string().uuid(),
  client_name: z.string(),
  name: z.string(),
  burn_percent: z.number().min(0).max(100),
  elapsed_percent: z.number().min(0).max(100),
  hours_burn_percent: z.number().min(0).max(100).nullable(),
  hours_used: z.number().nonnegative().nullable(),
  exhaust_label: z.string().nullable(),
  hours_cap: z.number().nullable(),
  amount_cap: z.number().nullable(),
  currency: z.string(),
  warn_80: z.boolean(),
  period_closed: z.boolean(),
})
export type RetainerBurnSnippet = z.infer<typeof RetainerBurnSnippetSchema>

export const InvoiceQueueItemSchema = z.object({
  id: z.string().uuid(),
  number: z.string(),
  client_id: z.string().uuid(),
  client_name: z.string(),
  total: z.number(),
  currency: z.string(),
  status: z.string(),
  created_by: z.string(),
})
export type InvoiceQueueItem = z.infer<typeof InvoiceQueueItemSchema>

export const TodayPayloadSchema = z.object({
  focusTasks: z.array(FocusTaskSchema).max(3),
  agentQueue: z.array(AgentQueueItemSchema),
  retainerAlerts: z.array(RetainerBurnSnippetSchema),
  needsSend: z.array(InvoiceQueueItemSchema),
  draftsToReview: z.array(InvoiceQueueItemSchema),
  activeProjectCount: z.number(),
  activeProjectWarn: z.boolean(),
  agentKillSwitchActive: z.boolean(),
  generatedAt: z.string().datetime(),
})
export type TodayPayload = z.infer<typeof TodayPayloadSchema>

export const SearchResultSchema = z.object({
  id: z.string(),
  kind: z.enum(['client', 'project', 'task', 'invoice']),
  title: z.string(),
  subtitle: z.string().nullable(),
  meta: z.string().nullable(),
})
export type SearchResult = z.infer<typeof SearchResultSchema>
