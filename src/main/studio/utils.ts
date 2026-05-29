import { randomUUID } from 'node:crypto'

export function nowIso(): string {
  return new Date().toISOString()
}

export function newId(): string {
  return randomUUID()
}

export function slugifyName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64) || 'item'
}

export function nextDuplicateSlug(base: string, taken: Set<string>): string {
  if (!taken.has(base)) return base
  let n = 2
  while (taken.has(`${base}-${n}`)) n++
  return `${base}-${n}`
}

export class StudioValidationError extends Error {
  constructor(message: string) {
    super(`STUDIO_VALIDATION: ${message}`)
    this.name = 'StudioValidationError'
  }
}

export class StudioNotFoundError extends Error {
  constructor(message = 'STUDIO_NOT_FOUND') {
    super(message)
    this.name = 'StudioNotFoundError'
  }
}

export class StudioLockedError extends Error {
  constructor(message = 'STUDIO_LOCKED') {
    super(message)
    this.name = 'StudioLockedError'
  }
}

export class StudioClientHasProjectsError extends Error {
  constructor(message = 'STUDIO_CLIENT_HAS_OPEN_PROJECTS') {
    super(message)
    this.name = 'StudioClientHasProjectsError'
  }
}

export class StudioTimerNotActiveError extends Error {
  constructor(message = 'STUDIO_TIMER_NOT_ACTIVE') {
    super(message)
    this.name = 'StudioTimerNotActiveError'
  }
}

export class StudioTimerAlreadyRunningError extends Error {
  constructor(message = 'STUDIO_TIMER_ALREADY_RUNNING') {
    super(message)
    this.name = 'StudioTimerAlreadyRunningError'
  }
}

export class StudioProjectReadonlyError extends Error {
  constructor(message = 'STUDIO_PROJECT_READONLY') {
    super(message)
    this.name = 'StudioProjectReadonlyError'
  }
}

export class StudioLedgerImmutableError extends Error {
  constructor(message = 'STUDIO_LEDGER_IMMUTABLE') {
    super(message)
    this.name = 'StudioLedgerImmutableError'
  }
}
