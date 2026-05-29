type WriteJob<T> = () => T | Promise<T>

/** Serializes all studio SQLite writes in the main process (IMP-0b-12). */
let chain: Promise<unknown> = Promise.resolve()

export function studioWriteQueue<T>(job: WriteJob<T>): Promise<T> {
  const next = chain.then(job)
  chain = next.then(
    () => undefined,
    () => undefined
  )
  return next
}

export function resetStudioWriteQueueForTests(): void {
  chain = Promise.resolve()
}
