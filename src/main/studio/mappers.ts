/** Map SQLite row (snake_case, 0/1 flags) → renderer-friendly shapes. */

export interface StudioClientRow {
  id: string
  slug: string
  name: string
  name_ar: string | null
  lifecycle_stage: string
  tax_rate: number | null
  currency: string
  is_demo: number
  email: string | null
  phone: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface StudioProjectRow {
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
  is_demo: number
  is_personal: number
  folder_missing: number
  created_at: string
  updated_at: string
}

export function mapClientRow(row: StudioClientRow) {
  return {
    ...row,
    is_demo: row.is_demo === 1,
  }
}

export function mapProjectRow(row: StudioProjectRow) {
  return {
    ...row,
    is_demo: row.is_demo === 1,
    is_personal: row.is_personal === 1,
    folder_missing: row.folder_missing === 1,
    is_sandbox: row.slug === 'sandbox',
  }
}
