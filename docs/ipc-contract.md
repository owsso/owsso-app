# IPC Contract — Owsso OS Studio Layer

> **Status:** Frozen at Phase 0 (IMP-0-18). New channels require spec update + contract revision.
> **Namespace:** `studio:*` (SQLite / AppData). Existing `tracker:*` and `workspace:*` unchanged.

## Conventions

- All handlers return `{ ok: true, data: T } | { ok: false, error: string, code?: string }`
- Writes serialized via `StudioWriteQueue` in main process
- Renderer never touches `fs` — IPC only
- UTC timestamps in payloads; render in operator timezone

---

## Bootstrap & Health

| Channel | Direction | Payload | Response |
| ------- | --------- | ------- | -------- |
| `studio:getStatus` | invoke | — | `{ schemaVersion, dbPath, projectsRootValid, demoCount }` |
| `studio:projectsRoot:get` | invoke | — | `{ valid, path, reason? }` |
| `studio:projectsRoot:choose` | invoke | — | `{ canceled, status }` — native folder picker; persists `OWSSO_PROJECTS_ROOT` to `.env` |
| `studio:projectsRoot:set` | invoke | `{ path: string }` | `{ valid, path, reason? }` — validates path exists |
| `studio:changed` | event (main→renderer) | `{ tables: string[] }` | — |

---

## Clients

| Channel | Payload | Response |
| ------- | ------- | -------- |
| `studio:clients:list` | `{ lifecycleStage?: string, includeDemo?: boolean }` | `Client[]` |
| `studio:clients:get` | `{ id: string }` | `Client` |
| `studio:clients:create` | `ClientCreate` | `Client` |
| `studio:clients:update` | `{ id, patch }` | `Client` |
| `studio:clients:delete` | `{ id }` | `{ deleted: boolean }` — blocked if client has open projects |
| `studio:clients:purgeDemo` | — | `{ purged: boolean }` |
| `studio:clients:timeline` | `{ clientId, types?, includeDemo?, month?, limit?, offset? }` | `TimelineEvent[]` |
| `studio:clients:timelineMonths` | `{ clientId, includeDemo? }` | `string[]` (YYYY-MM) |

---

## Projects

| Channel | Payload | Response |
| ------- | ------- | -------- |
| `studio:projects:list` | `{ clientId?, status?, includeDemo? }` | `Project[]` |
| `studio:projects:get` | `{ id }` | `Project` |
| `studio:projects:create` | `ProjectCreate` | `Project` |
| `studio:projects:update` | `{ id, patch }` | `Project` |
| `studio:projects:refreshFolder` | `{ id }` | `Project` — re-checks Drive folder existence |
| `studio:projects:delete` | `{ id }` | `{ deleted: boolean }` |

---

## Task Index (read-only cache)

| Channel | Payload | Response |
| ------- | ------- | -------- |
| `studio:taskIndex:query` | `{ projectIds?, status?, limit? }` | `TaskIndexEntry[]` |
| `studio:taskIndex:rebuild` | `{ projectId? }` | `{ count: number }` |

---

## Today & Search (Phase C)

| Channel | Payload | Response |
| ------- | ------- | -------- |
| `studio:today:getPayload` | `{ includeDemo?: boolean }` | `TodayPayload` (focus tasks, agent queue, retainer burn, invoice queues) |
| `studio:search:query` | `{ q: string, limit?: number, includeDemo?: boolean }` | `SearchResult[]` |
| `studio:context:getForProject` | `{ projectId: string }` | `{ client_name, retainer_burn_percent, retainer_name }` |
| `studio:agents:getKillSwitch` | — | `{ active: boolean }` |
| `studio:agents:engageKillSwitch` | `{ active?: boolean }` | `{ active: boolean }` |

---

## Finance (Phase E — partial)

| Channel | Payload | Response |
| ------- | ------- | -------- |
| `studio:invoices:list` | `{ status?, createdBy?, includeDemo? }` | `Invoice[]` (list stub enriched in Phase C) |
| `studio:invoices:get` | `{ id }` | `Invoice` |
| `studio:invoices:create` | draft payload | `Invoice` |
| `studio:invoices:update` | `{ id, patch }` | `Invoice` |
| `studio:invoices:transition` | `{ id, to: InvoiceStatus }` | `Invoice` |
| `studio:ledger:list` | `{ clientId?, limit? }` | `LedgerEvent[]` |

---

## Settings & Diagnostics

| Channel | Payload | Response |
| ------- | ------- | -------- |
| `studio:settings:get` | `{ keys?: string[] }` | `Record<string, string>` |
| `studio:settings:set` | `{ patch: Record<string, string> }` | `{ ok: true }` |
| `studio:diagnostics:export` | `{ verbosePii?: boolean }` | `{ zipPath: string }` |
| `studio:backup:create` | — | `{ path: string, integrityOk: boolean }` |
| `studio:backup:restore` | `{ path: string }` | `{ ok: boolean }` |
| `studio:export:snapshot` | — | `{ path: string }` |

---

## Retainers & Time (Phase D)

| Channel | Payload | Response |
| ------- | ------- | -------- |
| `studio:retainers:list` | `{ clientId?, includeDemo? }` | retainer rows |
| `studio:retainers:create` | `RetainerCreate` | retainer row |
| `studio:retainers:getBurn` | `{ id, includeDemo? }` | `RetainerBurnSnippet` |
| `studio:timeEntries:list` | `{ projectId?, taskId?, includeDemo?, limit? }` | `TimeEntry[]` |
| `studio:timeEntries:create` | `TimeEntryCreate` | `TimeEntry` |
| `studio:timer:getActive` | — | active timer or null |
| `studio:timer:start` | `{ projectId, taskId?, billable? }` | active timer |
| `studio:timer:stop` | — | `TimeEntry` |

---

## Error codes

| Code | Meaning |
| ---- | ------- |
| `STUDIO_BUSY` | SQLite busy — retry |
| `STUDIO_NOT_FOUND` | Row missing |
| `STUDIO_VALIDATION` | Zod/schema rejection |
| `STUDIO_LOCKED` | Optimistic lock conflict |
| `STUDIO_TIMER_NOT_ACTIVE` | Stop called with no running timer |
| `STUDIO_TIMER_ALREADY_RUNNING` | Start called while timer active |
| `STUDIO_PROJECT_READONLY` | Time tracking blocked on archived/done project |
| `STUDIO_CLIENT_HAS_OPEN_PROJECTS` | Client delete blocked by active projects |
| `STUDIO_PROJECTS_ROOT_INVALID` | OWSSO_PROJECTS_ROOT unset or missing |

Human-readable messages: `src/main/studio-errors.ts`
