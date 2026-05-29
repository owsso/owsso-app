import { z } from 'zod'
import { ProjectFsmStatusSchema } from './fsm.js'

/** Drive-side `.owsso-project.json` — parser router input. */
export const ProjectProfileSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  client_id: z.string().uuid().optional(),
  service_type: z.string().min(1),
  template_id: z.string().min(1),
  parser_version: z.union([z.literal(1), z.literal(2)]),
  created_at: z.string().datetime(),
  status: ProjectFsmStatusSchema.exclude(['today_pinned']),
})
export type ProjectProfile = z.infer<typeof ProjectProfileSchema>
