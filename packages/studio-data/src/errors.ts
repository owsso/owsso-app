export class StudioValidationError extends Error {
  constructor(message: string) {
    super(`STUDIO_VALIDATION: ${message}`)
    this.name = 'StudioValidationError'
  }
}
