import { createGzip } from 'node:zlib'
import { createReadStream, createWriteStream, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { pipeline } from 'node:stream/promises'

export const AGENT_LOG_CAP = 500
export const AGENT_LOG_ARCHIVE_BYTES = 1024 * 1024

export interface AgentLogEntry {
  timestamp: string
  agent_id: string
  action: string
  task_id?: string | null
  details?: string | null
}

export interface TrackerWithAgentLog {
  agent_log: AgentLogEntry[]
  [key: string]: unknown
}

/** Cap agent_log at 500 entries; gzip archive when archive file exceeds 1MB. */
export function rotateAgentLog<T extends TrackerWithAgentLog>(state: T, trackerPath: string): T {
  if (!Array.isArray(state.agent_log)) {
    state.agent_log = []
    return state
  }

  if (state.agent_log.length <= AGENT_LOG_CAP) {
    return state
  }

  const overflow = state.agent_log.length - AGENT_LOG_CAP
  const archived = state.agent_log.splice(0, overflow)
  appendAgentLogArchive(trackerPath, archived)
  return state
}

function archivePath(trackerPath: string): string {
  const dir = join(dirname(trackerPath), '.owsso-agent-log-archive')
  mkdirSync(dir, { recursive: true })
  return join(dir, 'agent-log.jsonl')
}

function appendAgentLogArchive(trackerPath: string, entries: AgentLogEntry[]): void {
  const path = archivePath(trackerPath)
  const lines = entries.map((e) => JSON.stringify(e)).join('\n') + '\n'
  writeFileSync(path, lines, { flag: 'a', encoding: 'utf-8' })
  maybeGzipArchive(path)
}

function maybeGzipArchive(path: string): void {
  try {
    const stat = readFileSync(path)
    if (stat.length <= AGENT_LOG_ARCHIVE_BYTES) return

    const gzPath = `${path}.${Date.now()}.jsonl.gz`
    const source = createReadStream(path)
    const dest = createWriteStream(gzPath)
    const gzip = createGzip()
    pipeline(source, gzip, dest)
      .then(() => {
        writeFileSync(path, '', 'utf-8')
      })
      .catch(() => {
        /* best-effort archive */
      })
  } catch {
    /* ignore */
  }
}

/** In-process write queue — serializes writes within one Node process. */
let writeChain: Promise<void> = Promise.resolve()

export function enqueueTrackerWrite<T>(fn: () => T | Promise<T>): Promise<T> {
  const run = writeChain.then(fn)
  writeChain = run.then(
    () => undefined,
    () => undefined
  )
  return run
}

/** Cross-process lock file — best-effort mutual exclusion between Electron + MCP. */
const LOCK_SUFFIX = '.owsso-write.lock'
const LOCK_STALE_MS = 30_000
const LOCK_RETRY_MS = 25
const LOCK_MAX_WAIT_MS = 10_000

function lockPath(trackerPath: string): string {
  return `${trackerPath}${LOCK_SUFFIX}`
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function withTrackerFileLock<T>(
  trackerPath: string,
  fn: () => T | Promise<T>
): Promise<T> {
  const lock = lockPath(trackerPath)
  const started = Date.now()

  while (true) {
    if (!existsSync(lock)) {
      try {
        writeFileSync(lock, `${process.pid}:${Date.now()}`, { flag: 'wx' })
        break
      } catch {
        /* another writer won the race */
      }
    } else {
      try {
        const raw = readFileSync(lock, 'utf-8')
        const ts = Number(raw.split(':')[1])
        if (Number.isFinite(ts) && Date.now() - ts > LOCK_STALE_MS) {
          renameSync(lock, `${lock}.stale`)
        }
      } catch {
        /* ignore stale check errors */
      }
    }

    if (Date.now() - started > LOCK_MAX_WAIT_MS) {
      throw new Error('Timed out waiting for tracker write lock.')
    }
    await sleep(LOCK_RETRY_MS)
  }

  try {
    return await fn()
  } finally {
    try {
      if (existsSync(lock)) {
        const raw = readFileSync(lock, 'utf-8')
        if (raw.startsWith(`${process.pid}:`)) {
          renameSync(lock, `${lock}.done`)
        }
      }
    } catch {
      /* ignore unlock errors */
    }
  }
}

export interface WriteTrackerOptions {
  trackerPath: string
  serialize: () => string
  /** Mutate state before serialize — e.g. rotate agent log, recompute progress. */
  prepare?: (parsed: TrackerWithAgentLog) => void
}

function sleepSync(ms: number): void {
  const end = Date.now() + ms
  while (Date.now() < end) {
    /* spin */
  }
}

export function withTrackerFileLockSync<T>(trackerPath: string, fn: () => T): T {
  const lock = lockPath(trackerPath)
  const started = Date.now()

  while (true) {
    if (!existsSync(lock)) {
      try {
        writeFileSync(lock, `${process.pid}:${Date.now()}`, { flag: 'wx' })
        break
      } catch {
        /* race */
      }
    } else {
      try {
        const raw = readFileSync(lock, 'utf-8')
        const ts = Number(raw.split(':')[1])
        if (Number.isFinite(ts) && Date.now() - ts > LOCK_STALE_MS) {
          renameSync(lock, `${lock}.stale`)
        }
      } catch {
        /* ignore */
      }
    }

    if (Date.now() - started > LOCK_MAX_WAIT_MS) {
      throw new Error('Timed out waiting for tracker write lock.')
    }
    sleepSync(LOCK_RETRY_MS)
  }

  try {
    return fn()
  } finally {
    try {
      if (existsSync(lock)) {
        const raw = readFileSync(lock, 'utf-8')
        if (raw.startsWith(`${process.pid}:`)) {
          renameSync(lock, `${lock}.done`)
        }
      }
    } catch {
      /* ignore */
    }
  }
}

let writeChainSync: Array<() => void> = []
let syncRunning = false

function drainSyncQueue(): void {
  if (syncRunning) return
  syncRunning = true
  try {
    while (writeChainSync.length > 0) {
      const job = writeChainSync.shift()
      job?.()
    }
  } finally {
    syncRunning = false
  }
}

export function enqueueTrackerWriteSync<T>(fn: () => T): T {
  let result!: T
  let error: unknown
  writeChainSync.push(() => {
    try {
      result = fn()
    } catch (err) {
      error = err
    }
  })
  drainSyncQueue()
  if (error) throw error
  return result
}

export async function writeTrackerAtomic(options: WriteTrackerOptions): Promise<void> {
  const { trackerPath, serialize, prepare } = options

  await enqueueTrackerWrite(async () =>
    withTrackerFileLock(trackerPath, async () => {
      const json = serialize()
      const parsed = JSON.parse(json) as TrackerWithAgentLog
      if (prepare) prepare(parsed)
      rotateAgentLog(parsed, trackerPath)
      const finalJson = JSON.stringify(parsed, null, 2)
      writeFileSync(trackerPath, finalJson, 'utf-8')
    })
  )
}

export function writeTrackerAtomicSync(options: WriteTrackerOptions): void {
  const { trackerPath, serialize, prepare } = options

  enqueueTrackerWriteSync(() =>
    withTrackerFileLockSync(trackerPath, () => {
      const json = serialize()
      const parsed = JSON.parse(json) as TrackerWithAgentLog
      if (prepare) prepare(parsed)
      rotateAgentLog(parsed, trackerPath)
      const finalJson = JSON.stringify(parsed, null, 2)
      writeFileSync(trackerPath, finalJson, 'utf-8')
    })
  )
}
