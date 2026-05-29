import { z } from 'zod'

/** CRM lifecycle stage (v1 filter-only; no kanban). */
export const LifecycleStageSchema = z.enum([
  'lead',
  'qualified',
  'proposal',
  'active',
  'nurture',
  'churned',
  'archived',
])
export type LifecycleStage = z.infer<typeof LifecycleStageSchema>
