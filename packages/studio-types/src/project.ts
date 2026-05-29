import { z } from 'zod'
import { ProjectFsmStatusSchema } from './fsm.js'

export const ProjectSchema = z.object({
  id: z.string().uuid(),
  client_id: z.string().uuid().nullable().optional(),
  name: z.string().min(1),
  slug: z.string().min(1),
  drive_folder: z.string().nullable().optional(),
  tracker_path: z.string().nullable().optional(),
  service_type: z.string().nullable().optional(),
  template_id: z.string().nullable().optional(),
  parser_version: z.union([z.literal(1), z.literal(2)]).nullable().optional(),
  status: ProjectFsmStatusSchema.default('lead'),
  is_demo: z.boolean().default(false),
  is_personal: z.boolean().default(false),
  folder_missing: z.boolean().default(false),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
})
export type Project = z.infer<typeof ProjectSchema>

export const ProjectCreateSchema = ProjectSchema.omit({
  id: true,
  created_at: true,
  updated_at: true,
  folder_missing: true,
}).extend({
  slug: z.string().min(1).optional(),
})
export type ProjectCreate = z.infer<typeof ProjectCreateSchema>

export const ProjectUpdateSchema = z.object({
  id: z.string().uuid(),
  expected_updated_at: z.string().datetime(),
  patch: ProjectSchema.omit({
    id: true,
    created_at: true,
    updated_at: true,
    folder_missing: true,
  }).partial(),
})
export type ProjectUpdate = z.infer<typeof ProjectUpdateSchema>

export const OPEN_PROJECT_STATUSES = ['lead', 'active', 'paused', 'today_pinned'] as const
export type OpenProjectStatus = (typeof OPEN_PROJECT_STATUSES)[number]

export const TaskIndexEntrySchema = z.object({
  project_id: z.string().uuid(),
  task_id: z.string().min(1),
  milestone_id: z.string().min(1),
  label: z.string(),
  status: z.enum(['todo', 'in_progress', 'review', 'done', 'blocked']),
  due_date: z.string().datetime().nullable().optional(),
  pinned: z.boolean().default(false),
  updated_at: z.string().datetime(),
})
export type TaskIndexEntry = z.infer<typeof TaskIndexEntrySchema>
