import { createGzip } from 'node:zlib';
import { createReadStream, createWriteStream, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pipeline } from 'node:stream/promises';
export const AGENT_LOG_CAP = 500;
export const AGENT_LOG_ARCHIVE_BYTES = 1024 * 1024;
/** Cap agent_log at 500 entries; gzip archive when archive file exceeds 1MB. */
export function rotateAgentLog(state, trackerPath) {
    if (!Array.isArray(state.agent_log)) {
        state.agent_log = [];
        return state;
    }
    if (state.agent_log.length <= AGENT_LOG_CAP) {
        return state;
    }
    const overflow = state.agent_log.length - AGENT_LOG_CAP;
    const archived = state.agent_log.splice(0, overflow);
    appendAgentLogArchive(trackerPath, archived);
    return state;
}
function archivePath(trackerPath) {
    const dir = join(dirname(trackerPath), '.owsso-agent-log-archive');
    mkdirSync(dir, { recursive: true });
    return join(dir, 'agent-log.jsonl');
}
function appendAgentLogArchive(trackerPath, entries) {
    const path = archivePath(trackerPath);
    const lines = entries.map((e) => JSON.stringify(e)).join('\n') + '\n';
    writeFileSync(path, lines, { flag: 'a', encoding: 'utf-8' });
    maybeGzipArchive(path);
}
function maybeGzipArchive(path) {
    try {
        const stat = readFileSync(path);
        if (stat.length <= AGENT_LOG_ARCHIVE_BYTES)
            return;
        const gzPath = `${path}.${Date.now()}.jsonl.gz`;
        const source = createReadStream(path);
        const dest = createWriteStream(gzPath);
        const gzip = createGzip();
        pipeline(source, gzip, dest)
            .then(() => {
            writeFileSync(path, '', 'utf-8');
        })
            .catch(() => {
            /* best-effort archive */
        });
    }
    catch {
        /* ignore */
    }
}
/** In-process write queue — serializes writes within one Node process. */
let writeChain = Promise.resolve();
export function enqueueTrackerWrite(fn) {
    const run = writeChain.then(fn);
    writeChain = run.then(() => undefined, () => undefined);
    return run;
}
/** Cross-process lock file — best-effort mutual exclusion between Electron + MCP. */
const LOCK_SUFFIX = '.owsso-write.lock';
const LOCK_STALE_MS = 30_000;
const LOCK_RETRY_MS = 25;
const LOCK_MAX_WAIT_MS = 10_000;
function lockPath(trackerPath) {
    return `${trackerPath}${LOCK_SUFFIX}`;
}
function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
export async function withTrackerFileLock(trackerPath, fn) {
    const lock = lockPath(trackerPath);
    const started = Date.now();
    while (true) {
        if (!existsSync(lock)) {
            try {
                writeFileSync(lock, `${process.pid}:${Date.now()}`, { flag: 'wx' });
                break;
            }
            catch {
                /* another writer won the race */
            }
        }
        else {
            try {
                const raw = readFileSync(lock, 'utf-8');
                const ts = Number(raw.split(':')[1]);
                if (Number.isFinite(ts) && Date.now() - ts > LOCK_STALE_MS) {
                    renameSync(lock, `${lock}.stale`);
                }
            }
            catch {
                /* ignore stale check errors */
            }
        }
        if (Date.now() - started > LOCK_MAX_WAIT_MS) {
            throw new Error('Timed out waiting for tracker write lock.');
        }
        await sleep(LOCK_RETRY_MS);
    }
    try {
        return await fn();
    }
    finally {
        try {
            if (existsSync(lock)) {
                const raw = readFileSync(lock, 'utf-8');
                if (raw.startsWith(`${process.pid}:`)) {
                    renameSync(lock, `${lock}.done`);
                }
            }
        }
        catch {
            /* ignore unlock errors */
        }
    }
}
function sleepSync(ms) {
    const end = Date.now() + ms;
    while (Date.now() < end) {
        /* spin */
    }
}
export function withTrackerFileLockSync(trackerPath, fn) {
    const lock = lockPath(trackerPath);
    const started = Date.now();
    while (true) {
        if (!existsSync(lock)) {
            try {
                writeFileSync(lock, `${process.pid}:${Date.now()}`, { flag: 'wx' });
                break;
            }
            catch {
                /* race */
            }
        }
        else {
            try {
                const raw = readFileSync(lock, 'utf-8');
                const ts = Number(raw.split(':')[1]);
                if (Number.isFinite(ts) && Date.now() - ts > LOCK_STALE_MS) {
                    renameSync(lock, `${lock}.stale`);
                }
            }
            catch {
                /* ignore */
            }
        }
        if (Date.now() - started > LOCK_MAX_WAIT_MS) {
            throw new Error('Timed out waiting for tracker write lock.');
        }
        sleepSync(LOCK_RETRY_MS);
    }
    try {
        return fn();
    }
    finally {
        try {
            if (existsSync(lock)) {
                const raw = readFileSync(lock, 'utf-8');
                if (raw.startsWith(`${process.pid}:`)) {
                    renameSync(lock, `${lock}.done`);
                }
            }
        }
        catch {
            /* ignore */
        }
    }
}
let writeChainSync = [];
let syncRunning = false;
function drainSyncQueue() {
    if (syncRunning)
        return;
    syncRunning = true;
    try {
        while (writeChainSync.length > 0) {
            const job = writeChainSync.shift();
            job?.();
        }
    }
    finally {
        syncRunning = false;
    }
}
export function enqueueTrackerWriteSync(fn) {
    let result;
    let error;
    writeChainSync.push(() => {
        try {
            result = fn();
        }
        catch (err) {
            error = err;
        }
    });
    drainSyncQueue();
    if (error)
        throw error;
    return result;
}
export async function writeTrackerAtomic(options) {
    const { trackerPath, serialize, prepare } = options;
    await enqueueTrackerWrite(async () => withTrackerFileLock(trackerPath, async () => {
        const json = serialize();
        const parsed = JSON.parse(json);
        if (prepare)
            prepare(parsed);
        rotateAgentLog(parsed, trackerPath);
        const finalJson = JSON.stringify(parsed, null, 2);
        writeFileSync(trackerPath, finalJson, 'utf-8');
    }));
}
export function writeTrackerAtomicSync(options) {
    const { trackerPath, serialize, prepare } = options;
    enqueueTrackerWriteSync(() => withTrackerFileLockSync(trackerPath, () => {
        const json = serialize();
        const parsed = JSON.parse(json);
        if (prepare)
            prepare(parsed);
        rotateAgentLog(parsed, trackerPath);
        const finalJson = JSON.stringify(parsed, null, 2);
        writeFileSync(trackerPath, finalJson, 'utf-8');
    }));
}
