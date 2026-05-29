export declare const AGENT_LOG_CAP = 500;
export declare const AGENT_LOG_ARCHIVE_BYTES: number;
export interface AgentLogEntry {
    timestamp: string;
    agent_id: string;
    action: string;
    task_id?: string | null;
    details?: string | null;
}
export interface TrackerWithAgentLog {
    agent_log: AgentLogEntry[];
    [key: string]: unknown;
}
/** Cap agent_log at 500 entries; gzip archive when archive file exceeds 1MB. */
export declare function rotateAgentLog<T extends TrackerWithAgentLog>(state: T, trackerPath: string): T;
export declare function enqueueTrackerWrite<T>(fn: () => T | Promise<T>): Promise<T>;
export declare function withTrackerFileLock<T>(trackerPath: string, fn: () => T | Promise<T>): Promise<T>;
export interface WriteTrackerOptions {
    trackerPath: string;
    serialize: () => string;
    /** Mutate state before serialize — e.g. rotate agent log, recompute progress. */
    prepare?: (parsed: TrackerWithAgentLog) => void;
}
export declare function withTrackerFileLockSync<T>(trackerPath: string, fn: () => T): T;
export declare function enqueueTrackerWriteSync<T>(fn: () => T): T;
export declare function writeTrackerAtomic(options: WriteTrackerOptions): Promise<void>;
export declare function writeTrackerAtomicSync(options: WriteTrackerOptions): void;
