/** Human-readable studio / SQLite error messages (IMP-0-07). */

const ERROR_MAP: Record<string, string> = {
  SQLITE_BUSY: 'The studio database is busy. Wait a moment and try again.',
  SQLITE_LOCKED: 'Another operation is writing to the studio database.',
  STUDIO_BUSY: 'The studio database is busy. Wait a moment and try again.',
  STUDIO_NOT_FOUND: 'That record could not be found.',
  STUDIO_VALIDATION: 'The data did not pass validation.',
  STUDIO_LOCKED: 'Someone else changed this record. Refresh and try again.',
  STUDIO_PROJECTS_ROOT_INVALID: 'Set a valid OWSSO_PROJECTS_ROOT before using Home or Business.',
  STUDIO_CLIENT_HAS_OPEN_PROJECTS: 'Cannot delete a client with open projects. Close or reassign them first.',
  STUDIO_TIMER_NOT_ACTIVE: 'No timer is running.',
  STUDIO_TIMER_ALREADY_RUNNING: 'Stop the current timer before starting another.',
  STUDIO_PROJECT_READONLY: 'This project is archived — time tracking is read-only.',
  STUDIO_LEDGER_IMMUTABLE: 'Ledger entries are append-only — post a compensating correction instead.',
  STUDIO_PDF_LOCAL_FAILED: 'Could not save the invoice PDF to local storage.',
  STUDIO_PDF_DRIVE_FAILED: 'Could not copy the invoice PDF to Google Drive.',
  STUDIO_INVALID_EMAIL: 'Client email is missing or invalid for mailto.',
  STUDIO_CLIENT_NO_EMAIL: 'Client has no email address configured.',
  STUDIO_CLIENT_NO_PHONE: 'Client has no phone number configured for WhatsApp.',
  STUDIO_NOTIFICATION: 'Could not open the send notification.',
  ELOCKED: 'Could not acquire tracker write lock. Another process may be writing.',
}

export function friendlyStudioError(raw: unknown): string {
  if (raw instanceof Error) {
    for (const [code, message] of Object.entries(ERROR_MAP)) {
      if (raw.message.includes(code)) return message
    }
    return raw.message
  }
  if (typeof raw === 'string') {
    for (const [code, message] of Object.entries(ERROR_MAP)) {
      if (raw.includes(code)) return message
    }
    return raw
  }
  return 'An unexpected error occurred.'
}

export function studioErrorCode(raw: unknown): string | undefined {
  const text = raw instanceof Error ? raw.message : String(raw)
  for (const code of Object.keys(ERROR_MAP)) {
    if (text.includes(code)) return code
  }
  return undefined
}
