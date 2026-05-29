import type { LifecycleStage } from '@owsso/studio-types'

export interface StudioClient {
  id: string
  slug: string
  name: string
  name_ar: string | null
  lifecycle_stage: string
  tax_rate: number | null
  currency: string
  is_demo: boolean
  email?: string | null
  phone?: string | null
  notes?: string | null
  created_at: string
  updated_at: string
}

export interface StudioProject {
  id: string
  client_id: string | null
  name: string
  slug: string
  drive_folder: string | null
  tracker_path: string | null
  service_type: string | null
  template_id: string | null
  parser_version: number | null
  status: string
  is_demo: boolean
  is_personal: boolean
  folder_missing: boolean
  is_sandbox: boolean
  created_at: string
  updated_at: string
}

export interface StudioRetainer {
  id: string
  client_id: string
  project_id: string | null
  name: string
  hours_cap: number | null
  amount_cap: number | null
  currency: string
  period_start: string | null
  period_end: string | null
  status: string
  is_demo: boolean
  created_at: string
  updated_at: string
}

export interface TimelineEvent {
  id: string
  client_id: string
  event_type: string
  title: string
  body: string | null
  occurred_at: string
  meta_json: string | null
  is_demo: boolean
  created_at: string
}

export interface StudioStatus {
  schemaVersion: number
  dbPath: string
  projectsRootValid: boolean
  projectsRoot: string | null
  demoCount: number
}

export interface ProjectsRootStatus {
  valid: boolean
  path: string | null
  reason?: string
}

export type DemoFilter = 'all' | 'live' | 'demo'
export type BusinessSubView = 'clients' | 'retainers' | 'finance'
export type SettingsTabId = 'appearance' | 'profile' | 'finance' | 'crm' | 'mcp' | 'diagnostics'
export type TimelineEventType = 'project' | 'invoice' | 'note' | 'lifecycle' | 'retainer' | 'all'

export const LIFECYCLE_STAGES: LifecycleStage[] = [
  'lead',
  'qualified',
  'proposal',
  'active',
  'nurture',
  'churned',
  'archived',
]

export type StudioIpcResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; code?: string }
