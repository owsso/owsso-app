# Owsso OS — Product Specification Document & Implementation Plan

> **Document type:** Product specification + implementation plan (single authoritative source).
> **Authority:** Supersedes `docs/05-Build-Plan.md` for execution tracking — see **§11** for task list.
> **Language:** English UI; bilingual-safe schema (`name_ar` as subtitle when present).
> **Product identity:** Owsso OS — Studio cockpit for freelance creative + agent execution.
> **Version:** **v6.5** — quality gates, IPC contract, backup strategy, styling + a11y clarity. Date of record: git history.

------

## 0. Executive Summary

**Product promise (v1):** *Studio cockpit* — one place to see what matters today, run agents on real projects, and administer clients, retainers, and money.

**60-second killer demo (lead):** Open Owsso → within 5 seconds see **3 focus tasks for today**, **Client X silent 11 days**, **Retainer Y exhausts on the 18th**, **Invoice INV-042 waiting to send** → one click send invoice → one click agent picks up next blocked task. This is **⌘0 Home + Today + Needs-send queue + retainer burn**.

**Secondary demo:** Live DAG dependency graph + agent execution visualization (Swim Lane / Agent Hub) — impressive *after* the business engine works, not as the lead.

**Strategy:** Evolution, not revolution. Preserve vibe-coding, MCP, Swim Lane, Task Board, Agent Hub, Calendar. Add studio business layer in AppData SQLite — never inside tracker JSON.

**Operator state:** No live data. Seed **10 high-fidelity demo records** (3 real Drive links + 7 virtual). No welcome wizard — solo operator; **silent auto-migrate + seed** on first launch.

**Feel:** Apple **Pro app** precision (Final Cut density). Shared design language across Home and Business. **Restrained** motion — one subtle celebration on retainer-period-close or invoice-paid. SF Pro-like type ramp with **3 bundled font options** only (Inter, JetBrains Mono, Noto Sans Arabic).

**Storage:** `%APPDATA%/Owsso OS/data/studio.db` + WAL + **StudioWriteQueue**. Drive = project files + `_studio/studio.lock` + JSON export only — **never SQLite or node_modules on Drive**.

**Repo split (three locations):** see [`docs/02-Architecture.md`](docs/02-Architecture.md) · [`docs/architecture-overview.md`](docs/architecture-overview.md).

- **`C:\dev\owsso-app\`** — code, npm, Electron, MCP (local git)
- **`h:\My Drive\owsso\-   owsso-os\`** — specs, schemas, templates, skills, `03-Projects/` trackers
- **`%APPDATA%/Owsso OS/`** — runtime DB, logs, cache (local only)

**v1 ship target:** **M0 start 2026-06-01 · v1 ship 2026-10-10** (~**18 calendar weeks**). Deferred scope in [`docs/v1.1-backlog.md`](docs/v1.1-backlog.md). Anything not landed by target date → **v1.1** (see **§10**).

**Estimate discipline:** §11 phase windows allow **1-week ramp overlap** only (prior phase test/integration while next starts). Operator focus is sequential. S/M/L = relative sizing, not calendar days.

------

## 1. Operator Profile & Constraints

- Solo studio; human owns design; agents own execution.
- Drive = project file transport only.
- **First launch:** invalid/missing `OWSSO_PROJECTS_ROOT` → **block with setup screen** (Home/Business disabled until path set).
- **No welcome wizard** (R4-5/R4-6 — operator-only tool).
- **After demo purge:** empty-state CTA — "Add first client" / "Import from CRM lead" (no auto re-seed).
- **Spec is law:** implementation diverges → **update this document first**, then code.
- **Spec hierarchy:** this document is the **single authoritative source**. [`docs/03-Operations.md`](docs/03-Operations.md) = folder conventions + mutation rules (historical data-model sections superseded). [`docs/01-Overview.md`](docs/01-Overview.md) = orientation only.

------

## 2. Daily Success & Navigation

**Today algorithm:** max 3 human-focus tasks — rank by **due date**, then **manual pin** priority. Reads tracker JSON only for **active / today-pinned** projects from SQLite (see §9).

**Today perf guidance:** keep **≤15 projects** in `active` status for Today perf; promoting a 16th active project shows a warn-toast. Respects operator autonomy without hard-blocking.

**Home layout:** client projects primary grid; **personal projects secondary section** below.

**Nav:**

```
⌘0 Home    ⌘1 Business    ⌘2 Swim Lane    ⌘3 Task Board    ⌘4 Agent Hub    ⌘5 Calendar    ⚙ Settings
```

- **Context bar** (project views): client name + retainer burn always visible.
- **Client click from Home:** **inline slide-over panel** (480–560px; dismiss Esc / click-outside / close) — not navigate away.
- **Settings:** dedicated route (`⌘,`) with left rail — Appearance / Profile / Finance / CRM / MCP / Diagnostics. Migrate existing `AppearanceSettingsPanel` into Appearance tab (IMP-A-01).
- **⌘K search:** projects + clients + invoices + tasks. **Keyboard navigation** of Today + Home grid is v1-required.
- **Business finance:** **resizable splitter** list/detail; split ratio persists across sessions.
- **Business CRM v1:** `lifecycle_stage` field + filter — **no kanban v1** ([`docs/v1.1-backlog.md`](docs/v1.1-backlog.md)).
- **Client record:** **timeline** — virtualized (`@tanstack/react-virtual`), paginated by month, type-filter chips.
- **Retainer admin:** **Clients detail + dedicated Retainers tab** (both).
- **Today queues:** **Needs send** (approved-unsent) + **Drafts to review** (`status='draft' AND created_by='agent'`).
- **Agent kill-switch:** Agent Hub header + **`⌘.`** — halt all running agents.
- **Help:** tooltips + **`?` overlay** (shortcut sheet + glossary).
- **Demo filter:** All / Live / Demo — **Live hides all `is_demo=1` projects from grid** (IMP-A-05).

------

## 3. Business Model (summary)

Dual-cap retainers · contract anniversary + pro-rata · **linear burn projection** · **global 80% warn threshold** · effective caps on retainer card · non-billable internal tasks **do not** count toward hours cap.

Currency: native EGP/USD · base USD · **flat `tax_rate` per client** + line override + named presets · ledger immutable · demo excluded · **FX rate manual** with staleness enforcement (IMP-E-08).

FSM + `lifecycle_stage` on cards · slugs auto+suffix on duplicate.

**Invoice lifecycle (v1):** `draft` → `approved` → `sent`. Column **`created_by: 'human' | 'agent'`**. Today **Drafts to review** = filter where `status='draft' AND created_by='agent'`. Human-created drafts use same `draft` status; operator approves both via the same action.

**Rejection:** operator marks agent draft **`rejected`** with optional reason. Rejected drafts persist (audit trail); do not re-queue automatically.

**Send channel memory:** last-used channel **per client** (R4-44 — see [`docs/decisions/round-4.md`](docs/decisions/round-4.md)).

------

## 4. Architecture (summary)

Two layers: AppData SQLite SSOT ↔ Drive project folders.

**Process safety (IMP-0b-06):** `app.requestSingleInstanceLock()` (local, exact) + **`03-Projects/_studio/studio.lock`** on Drive (heartbeat-lite). If Drive unreachable at start: **skip lock write**, log info, continue — cross-machine warning unavailable until reconnect.

**Cross-machine warning (IMP-0b-07):** reads `studio.lock` on Drive. **Best-effort only** — Google Drive sync latency may delay detection by minutes. Use case is operator awareness, not collision prevention. Single-machine collision is exact via IMP-0b-06.

**Migration (IMP-0b-03):** transaction-wrapped per-version migrations · pre-migrate snapshot · on detected partial migration: **auto-restore from pre-migrate snapshot**, log to diagnostics (no operator prompt under failure pressure).

**SQLite driver (Phase 0b):** `better-sqlite3` or `node:sqlite` — document choice + rebuild script.

**StudioWriteQueue:** all SQLite writes (UI, IPC, MCP) serialized in main process.

**MCP write boundary:** applies to **`studio.db` only**. Tracker JSON writes (`start_task`, `complete_task`, etc.) continue via existing mcp-server path through **tracker write queue** (IMP-0-03/0-04) — not blocked by studio write scope. Studio DB: **`create_invoice_draft` only**.

**Today / Home aggregation:** **read-only** for all tracker files — never writes from dashboard views (§15 Risk 2).

**Sandbox:** purple accent · Demo badge · hand-authored fixture (v1) · MCP writes to `is_demo=1` partition · convert-to-live wizard → v1.1.

**Offline:** Business/Finance fully offline. Project views use cached tracker when Drive offline.

**Scale target v1:** 50 clients · 100 projects · 1000 tasks. Home grid virtualized.

**Security:** OS encryption sufficient v1 · TRN masked on Home · redacted export (R4-50) · log scrub policy below.

**Log scrub policy (default):** redact `client.name`, `legal_entity.trn`, `invoice.amount`, `invoice.currency`, `email_address`, `phone`. Preserve `event_type`, `timestamp`, `project_id`, `task_id`, `error_code`, stack traces. Toggle: Settings → Diagnostics → **"Verbose logs (include PII)"**.

**Crash dumps:** auto-captured to `logs/crashes/`; diagnostic zip includes last 5 (IMP-0-06).

**Backup / restore (v1 must-have — IMP-0b-15):** auto-backup on graceful quit + every 4h while running; **keep last 5** in `%APPDATA%/Owsso OS/backups/`; `PRAGMA integrity_check` on each backup; restore via Settings. Manual Drive JSON export (IMP-0b-10) is secondary.

**IPC contract:** all `studio:*` channels enumerated in [`docs/ipc-contract.md`](docs/ipc-contract.md) — freeze before Phase A (IMP-0-18).

**Styling:** **Keep Tailwind CSS v4.** Tokens = `tokens.css` custom properties wired into Tailwind `@theme` (IMP-A-02). No mid-project migration off Tailwind for existing views.

**Distribution:** v1 = **unsigned local builds** (SmartScreen warnings expected on Windows). Code signing → v1.1 when distributing to first external client.

**Display time:** UTC in DB; render in operator local timezone with Settings override.

### 4.5 Explicit non-goals (v1)

- Multi-user collaboration UX (single writer + best-effort warning)
- Full heartbeat force-takeover dialog (v2)
- Tax rules engine · recurring invoices · agent invoice send · email-inbound
- Mobile / web companion · plugin SDK · cloud sync
- YAML DAG templates (TS template v1) · CRM kanban (v1.1)
- Partial payments · router hydration · per-category folder parser · convert-to-live wizard
- Code signing (v1.1)
- **`studio-hub.json` intermediate store** — rejected; see §15 Challenge 2 note

### 4.6 Canonical data locations (Operations vs Vision resolved)

| Domain | Legacy Operations pattern | **v1 canonical** | Drive role |
| ------ | ------------------------- | ---------------- | ---------- |
| Invoices + ledger | `01-Global-HQ/Invoices-Ledger/INV-*.json` | **`studio.db` tables** | PDF export + optional snapshot backup only |
| CRM pipeline | `crm_pipeline.json` | **SQLite** `clients.lifecycle_stage` | Import once; no dual-write v1 |
| Project index | `projects.index.json` | **SQLite** `projects` | One-time import (IMP-0b-04); manual re-export optional |
| Morning radar | `agency_dashboard.json` | **Derived** Today/Home views | No separate dashboard JSON v1 |
| Task + agent state | `owsso-tracker.json` per project | **Tracker JSON** (unchanged) | Drive project folder |
| Project profile | *(none)* | **`{folder}/.owsso-project.json`** | Bridges studio layer ↔ parser template |

Skills that write legacy paths (`invoice-tracker`, etc.) remain for regression until **IMP-G-07** studio MCP tools replace them — then skills get updated to call MCP, not write Drive ledger JSON.

------

## 5. Pipeline, Finance, Agents (summary)

- **Parser (Floor −1):** **Dual pipeline** — do not rewrite legacy parser. Route by `.owsso-project.json` → `parser_version`: **1** = legacy ACI/Talkstore (`_test`, `_sandbox`); **2** = template pipeline (TS template v1 → YAML v2). See §15 Challenge 1.
- DAG v1: hard-coded TS template · unified diff · gate in `@owsso/studio-types/src/gates.ts`.
- PDF: Electron printToPDF · Owsso default template.
- Send: last-used per client · mailto + reveal PDF · Needs send + Drafts to review queues.
- **Agent context pack (Phase G):** MCP `get_agent_context_pack({ project_id })` returns bounded bundle: studio snapshot slice + that project's tracker summary + manifesto/roadmap excerpts. **Token budget:** hard cap ~8k tokens; truncate roadmap; never full multi-project dump. All agent mutations require explicit **`project_id`** (no implicit "current project").
- MCP: `get_today_payload` (Phase C) · read-only studio + `get_retainer_burn` + `create_invoice_draft` (Phase G).

------

## 6. Resolved Decisions Log (product-shaping)

> Full audit trail: [`docs/decisions/round-4.md`](docs/decisions/round-4.md). When a product-shaping decision changes, add a row there in the same commit (§7.7).

| ID | Decision |
| -- | -------- |
| R4-1 | Product promise: **Studio cockpit** |
| R4-2 | Killer demo: **Today/Home flow** (lead) · DAG secondary |
| R4-4 | Feel: **Apple Pro precision** |
| R4-13 | Motion: **restrained** — one celebration on retainer-close or invoice-paid |
| R4-17 | Client from Home: **slide-over panel** (480–560px) |
| R4-18 | Settings: **dedicated route** (`⌘,`), left rail |
| R4-21 | Sandbox v1: **hand-authored fixture** |
| R4-81 | CRM v1: **`lifecycle_stage` + filter** only |

------

## 7. Implementation Constraints

1. Zero regression: MCP `prepare/build/sweep` on `_test` = **release gate**.
2. Do not delete Swim Lane, Task Board, Agent Hub, Calendar, MCP workflow.
3. Studio DB AppData only · main-process writes via **StudioWriteQueue** · append-only ledger.
4. No seed creates Drive folders.
5. Spec updated before code when behavior changes.
6. **CI from day 1:** `tsc --noEmit` (strict) + vitest + parser dry-run from IMP-0-10. Playwright + axe-core from IMP-R-05 / IMP-R-07.
7. **Decisions sync:** product-shaping changes → row in [`docs/decisions/round-4.md`](docs/decisions/round-4.md) in same commit.
8. **TypeScript strict:** `strictNullChecks` + `noUncheckedIndexedAccess` enabled repo-wide; no new `@ts-ignore` without decision log entry.
9. **Phase quality gates:** every phase ship meets **§16** (zero P0, IPC error tests, DoD complete).

------

## 8. Final Review — Ready to Build

| Area | Status |
| ---- | ------ |
| Product identity | ✅ |
| Architecture | ✅ |
| Data model / §9 | ✅ |
| UX / navigation | ✅ |
| Estimates / calendar | ✅ §12 (~18 weeks) |
| QA gates | ✅ §16 phase quality gates |
| Supporting docs | ✅ IPC contract · architecture ER diagram · release checklist |

------

## 9. SSOT Join Contract (tracker JSON ↔ studio SQLite)

**ER diagram:** [`docs/architecture-overview.md`](docs/architecture-overview.md) · **IPC channels:** [`docs/ipc-contract.md`](docs/ipc-contract.md).

| Domain | Source of truth | Join / refresh |
| ------ | --------------- | -------------- |
| Task identity + status | **tracker JSON** | `project.tracker_path` + `task.id` |
| Agent execution state (running / blocked / waiting / log) | **tracker JSON** `_agent` block + rotated archive (IMP-0-05) | Watcher invalidates Agent Hub + Today queues |
| Time + money + relations | **SQLite** | `project.id` ↔ tracker via `projects.tracker_path` |
| Project profile + parser routing | **`{folder}/.owsso-project.json`** | `parser_version`, `template_id`, `client_id`, `service_type` → selects pipeline (§15) |
| Project ↔ Drive folder | **SQLite** + profile file | `projects.tracker_path`, `drive_folder` |
| Retainer burn, invoices, ledger | **SQLite** | `project.client_id`, `retainer.project_id` |
| Today composition | **Derived view (read-only)** | Tracker tasks (active/today-pinned) + SQLite burn + queues; **never writes tracker JSON** |

**Project profile (`.owsso-project.json`):**

```typescript
interface ProjectProfile {
  id: string              // UUID
  name: string
  client_id?: string      // SQLite client FK
  service_type: string    // e.g. 'brand-motion-website'
  template_id: string     // e.g. 'brandMotionWebsite.v1'
  parser_version: 1 | 2   // 1 = legacy ACI, 2 = template pipeline
  created_at: string      // ISO UTC
  status: 'lead' | 'active' | 'paused' | 'done'
}
```

Stored at `{project_folder}/.owsso-project.json`. Created on project scaffold. Parser router reads this before choosing pipeline.

**Orphan policy:** `time_entries.task_id` = **loose string, no FK**. Orphans allowed (R4-28). Count in diagnostic export.

**Tracker lifecycle:** Tracker never references SQLite IDs. SQLite project removal leaves Drive tracker intact (re-import on scan).

**Refresh semantics:**
- Tracker watcher → invalidate caches; parsed JSON in memory per watched file.
- SQLite `studio:changed` IPC → re-render Business + Today money sections.
- **Today perf:** tracker JSON only for `status IN ('active', 'today_pinned')`; warn at >15 active projects.

------

## 10. v2 / v1.1 Backlog

Full task tables: [`docs/v1.1-backlog.md`](docs/v1.1-backlog.md). Summary: CRM kanban, partial payments, router hydration, folder parser, convert-to-live, service catalog, weekly auto-export, code signing, **large-view component splits** (§15 Risk 6).

------

## 15. Critical Risks & Technical Debt

> **M1 gate:** IMP-0-14 (Floor −1 parser modernization).

### Challenge 1 — Parser migration (hardest problem) 🔴

**Do not rewrite `parser.ts`.** Keep legacy path for `_test`, `_sandbox`, and any project with `parser_version: 1`.

**Dual-pipeline (IMP-0-14):**

```text
.owsso-project.json → parser_version
  ├─ 1 → legacy/aci-talkstore.ts (existing behavior, extracted maps)
  └─ 2 → template-pipeline.ts (template_id → TS/YAML → tracker)
```

- Legacy maps move to `parser/profiles/aci-talkstore.ts` — **no regression**
- New pipeline reads service template + roadmap; generates studio lanes (discovery→strategy→identity, not Shopify deps)
- `generateTrackerState()`: metadata from profile + roadmap + merge — never hardcoded Talkstore
- **`domainModel.ts`:** lanes from tracker `schedule.phases`

**DoD:** Branding project gets correct lanes; `_test` MCP gate unchanged.

### Challenge 2 — SQLite introduction 🟡

**SQLite from 0b** (not `studio-hub.json` — rejected; third SSOT). **Incremental migrations:**

| Version | Tables | Phase |
| ------- | ------ | ----- |
| v1 | `clients`, `projects`, `settings`, `task_index` | 0b |
| v2 | `time_entries`, `retainers`, `services` | D |
| v3 | `invoices`, `ledger_events` | E |

### Challenge 3 — Today cross-project aggregation 🔴

Single-project views stay as-is. Today needs N projects via **`task_index`** (0b-14) + read-only aggregation (C-01/C-02) + SQLite retainer math (C-03).

### Challenge 4 — Agent context pack 🟡

**IMP-G-06:** `get_agent_context_pack({ project_id })` — bounded ~8k tokens; explicit `project_id` on all mutations. **IMP-0-17:** skill→tool map.

### Challenge 5 — Two specification systems ✅

Resolved in **§4.6**. [`docs/03-Operations.md`](docs/03-Operations.md) superseded for data model.

### Other code risks

- **JSON concurrency:** tracker write queue (0-03/0-04) + read-only Today
- **Two-folder confusion:** three-location split (§0)
- **MCP monolith:** IMP-0-15 split before studio tools
- **Schema gap:** IMP-0-16 ajv
- **Large views/CSS (86KB styles.css):** v1.1; new views component-scoped

------

## 11. Implementation Plan — Phases & Tasks

> **Codebase:** `C:\dev\owsso-app` · **Drive data:** `h:\My Drive\owsso\-   owsso-os\`
>
> **Phase order:** Listed in **build order**, not alphabetical. **F runs after G** — see §12.
>
> **Phase decision log:** At each phase ship, append 3–5 rows to [`docs/decisions/round-4.md`](docs/decisions/round-4.md) or `docs/decisions/phase-X.md` for implementation choices not yet in §6.
>
> **Legend:** `[ ]` task · **DoD** = Definition of Done · **Dep** = dependency · **Est** = S/M/L relative sizing

---

### Phase 0 — Foundations

**Calendar target:** weeks 1–3 · **Target end:** 2026-06-20

| ID | Task | Dep | Est |
| -- | ---- | --- | --- |
| IMP-0-00 | **4h spike + npm workspaces:** validate electron-vite topology with dual `node_modules`; convert root to workspaces; document layout in `docs/architecture-overview.md` | — | M |
| IMP-0-01 | `packages/studio-types` — FSM, lifecycle, Client, Project, Invoice, TimeEntry, LedgerEvent Zod schemas | 0-00 | M |
| IMP-0-02 | Wire `@owsso/studio-types` into renderer, main, mcp-server | 0-01 | S |
| IMP-0-03 | Main-process **tracker write queue**; route renderer + IPC tracker saves | — | M |
| IMP-0-04 | MCP tracker writes via same path; integration test no race with queue | 0-03 | S |
| IMP-0-05 | Agent log rotation: cap 500, archive, gzip if >1MB | 0-03 | S |
| IMP-0-06 | **Diagnostic export:** zip logs + version + workspace status + orphan count + **last 5 crash dumps** from `logs/crashes/` | — | S |
| IMP-0-07 | Human-readable error map (SQLite BUSY → friendly message) | — | S |
| IMP-0-08 | Unit tests: studio-types validators | 0-01 | S |
| IMP-0-09 | Integration test: concurrent tracker write simulation | 0-03 | M |
| IMP-0-10 | **GitHub Actions CI:** Node 20, Windows, `tsc --noEmit` (strict) + vitest + parser dry-run | 0-00 | S |
| IMP-0-12 | Ensure [`docs/decisions/round-4.md`](docs/decisions/round-4.md) complete; verify link from §6 | — | S |
| IMP-0-13 | Ensure [`docs/v1.1-backlog.md`](docs/v1.1-backlog.md) complete | — | S |
| IMP-0-14 | **Floor −1 / dual parser (M1 gate):** legacy `aci-talkstore.ts` unchanged; new `template-pipeline.ts`; router on `.owsso-project.json` `parser_version`; profile schema in `@owsso/studio-types`; **`domainModel.ts` lanes from tracker** | 0-08 | L |
| IMP-0-15 | **Split MCP tools** before studio MCP phase | 0-02 | M |
| IMP-0-16 | **ajv schema validation** on tracker + index writes | 0-01, 0-14 | M |
| IMP-0-17 | **Skill→MCP tool map:** [`docs/skill-tool-map.md`](docs/skill-tool-map.md) | 0-15 | S |
| IMP-0-18 | **IPC contract:** author [`docs/ipc-contract.md`](docs/ipc-contract.md); freeze before Phase A | 0-01 | S |

**Phase 0 DoD:** §16 gates · workspaces + CI green · MCP `_test` gate · **IMP-0-14 + IMP-0-18 complete before M1**

---

### Phase 0b — Studio DB & Migration

**Calendar target:** weeks 2–4 (1-week ramp with Phase 0) · **Target end:** 2026-07-04

| ID | Task | Dep | Est |
| -- | ---- | --- | --- |
| IMP-0b-01 | AppData bootstrap: `data/`, `logs/`, `cache/`, `logs/crashes/` | 0-01 | S |
| IMP-0b-02 | `StudioDatabase`: driver choice doc, WAL, checkpoint on blur | 0b-01 | M |
| IMP-0b-03 | Migrations framework; **v1 schema only:** `clients`, `projects`, `settings`, `task_index`; `BEGIN IMMEDIATE…COMMIT` per version; pre-migrate snapshot; partial migrate → auto-restore. Finance tables = **migration v3** in Phase E | 0b-02 | L |
| IMP-0b-04 | Importer: `projects.index.json` + sidecars → SQLite | 0b-03 | M |
| IMP-0b-05 | Auto-run migration on launch if `schema_version` < required | 0b-04 | S |
| IMP-0b-06 | **Process safety:** `requestSingleInstanceLock()` + **`studio.lock`** on Drive (skip if Drive offline; clear on graceful quit) | 0b-02 | S |
| IMP-0b-07 | Cross-machine warning toast: read `studio.lock` hash vs current (best-effort) | 0b-06 | S |
| IMP-0b-08 | IPC **`studio:*` stubs** per [`docs/ipc-contract.md`](docs/ipc-contract.md) | 0b-03, 0-18 | M |
| IMP-0b-09 | Invalid `OWSSO_PROJECTS_ROOT` → setup screen | — | M |
| IMP-0b-10 | Manual export → `03-Projects/_exports/studio-snapshot.json` (Settings; secondary to local DB backup) | 0b-03 | S |
| IMP-0b-11 | Migration test: real index copy + simulated crash mid-migrate → auto-restore | 0b-04 | S |
| IMP-0b-12 | **StudioWriteQueue:** serialize all SQLite writes | 0b-02 | M |
| IMP-0b-14 | **`task_index` cache table** | 0b-03, 0-03 | M |
| IMP-0b-15 | **Auto-backup:** on quit + every 4h; rotate last 5; `integrity_check`; restore IPC per contract | 0b-02 | M |

**Phase 0b DoD:** §16 gates · DB + importer · auto-restore · **backup rotate + integrity pass** · task_index seeded

---

### Phase S — Seed & Compliance

**Calendar target:** week 5 (starts as 0b completes)

| ID | Task | Dep | Est |
| -- | ---- | --- | --- |
| IMP-S-01 | `seed-studio.mjs` — 10 clients/projects (3 real + 7 virtual); add **`--scale=N`** for perf fixture | 0b-03 | L |
| IMP-S-02 | `seed-compliance.mjs` — legal entity, tax presets, USD/EGP rate | 0b-03 | M |
| IMP-S-03 | npm scripts `seed:studio`, `seed:compliance`; wipe `is_demo` only on re-run | S-01 | S |
| IMP-S-04 | `docs/seed-data-dictionary.md` | S-01 | S |
| IMP-S-05 | CI fixture: seed into temp DB | S-01 | S |
| IMP-S-06 | **Dogfood:** author `docs/roadmap.md` from §11; parse to tracker; manage v1 build from Owsso once M1 Home/Today land | A-03, C-01 | M |

---

### Phase A — Home Shell

**Calendar target:** weeks 5–7 · **Target end:** 2026-07-25

| ID | Task | Dep | Est |
| -- | ---- | --- | --- |
| IMP-A-01 | Home nav (⌘0); Settings gear → route; migrate **`AppearanceSettingsPanel`**; sidebar **aria + keyboard nav** | 0b-08 | M |
| IMP-A-02 | **`tokens.css`** design tokens (CSS vars) + Tailwind v4 `@theme` wiring; **3-font picker**; keep Tailwind utilities — no rewrite of existing views | — | M |
| IMP-A-03 | Home grid: client + personal sections; FSM + lifecycle; **design QA checklist in DoD** (density, type ramp, FSM tokens) | A-01 | L |
| IMP-A-04 | Demo pill + purple sandbox banner | A-03 | S |
| IMP-A-05 | Demo filter All/Live/Demo — **Live hides `is_demo=1` from grid**; Settings "Show demo data" master toggle | A-03 | S |
| IMP-A-06 | Virtualized grid — add **`@tanstack/react-virtual`**; reuse in B-02 timeline | A-03 | M |
| IMP-A-08 | Client slide-over (480–560px; Esc/outside/close; **aria + keyboard** in DoD) | A-03 | M |
| IMP-A-09 | Sandbox: hand-authored fixture JSON mock Task Board | S-01 | M |

*Deferred v1.1 (IDs frozen):* A-07 · A-10 · A-12 — see [`docs/v1.1-backlog.md`](docs/v1.1-backlog.md).

**Phase A DoD:** §16 gates · Home + Sandbox · Settings route · **axe-core pass on Home + Settings** · landmarks · focus management on route change · `prefers-reduced-motion` honored · token contrast WCAG AA · release checklist started

---

### Phase B — Business Shell & CRUD

**Calendar target:** weeks 8–9

| ID | Task | Dep | Est |
| -- | ---- | --- | --- |
| IMP-B-01 | Business nav shell; remember-last sub-view | A-01 | M |
| IMP-B-02 | Clients list + timeline (`@tanstack/react-virtual`, monthly pages, filter chips) | 0b-08, A-06 | L |
| IMP-B-03 | Client CRUD IPC + optimistic lock | B-02 | M |
| IMP-B-04 | Project CRUD; Drive link; `folder_missing` on focus + manual refresh + **max once per 5 min** | B-03 | M |
| IMP-B-05 | Block client delete if open projects | B-03 | S |
| IMP-B-06 | Slug auto + `-2` suffix; `name_ar` subtitle | B-03 | M |
| IMP-B-07 | Retainers tab + client detail section | B-02 | M |
| IMP-B-08 | Settings route shell: left rail + all tabs | A-01 | M |
| IMP-B-09 | Empty state after demo purge CTA | A-05 | S |
| IMP-B-10 | `lifecycle_stage` + filter | B-02 | S |

**Phase B DoD:** §16 gates · client/project CRUD · **new IPC channels have error-path tests**

---

### Phase C — Today, Search

**Calendar target:** weeks 9–10 (1-week ramp with B) · **M2 alpha:** 2026-08-15

| ID | Task | Dep | Est |
| -- | ---- | --- | --- |
| IMP-C-01 | Today: max 3 focus; §9 join; **read-only** tracker reads; active/today-pinned; prefer **`task_index`**; >15 active warn | A-03, 0b-14 | L |
| IMP-C-02 | Agent queue + blocked/waiting | C-01 | M |
| IMP-C-03 | Retainer burn snippets | B-07 | M |
| IMP-C-04 | **Needs send** queue + badge (9+ cap) | C-01 | S |
| IMP-C-06 | Context bar: client + retainer burn | A-01 | S |
| IMP-C-07 | ⌘K search + keyboard nav | B-02 | L |
| IMP-C-08 | MCP `get_today_payload` | C-01 | M |
| IMP-C-10 | `?` help overlay | A-01 | S |
| IMP-C-11 | Agent kill-switch + `⌘.` | A-01 | S |
| IMP-C-12 | **Drafts to review:** `status='draft' AND created_by='agent'`; badge → Business Finance | C-01 | S |

*Deferred v1.1:* C-05 router hydration.

**Phase C DoD:** §16 gates · Today ≤8s · agent-loop smoke · **IPC error tests for today + search**

---

### Phase D — Time & Retainer Engine

**Calendar target:** weeks 11–12

| ID | Task | Dep | Est |
| -- | ---- | --- | --- |
| IMP-D-01 | `time_entries` + telemetry; `task_id` loose string | 0b-03 | M |
| IMP-D-02 | Timer on Task Board + Task Detail | — | M |
| IMP-D-03 | Auto-estimate on MCP complete_task | 0-03 | M |
| IMP-D-04 | Demo telemetry excluded | D-03 | S |
| IMP-D-05 | Pro-rata + anniversary (31st edge); **subtle retainer-period-close celebration in DoD** | B-07 | L |
| IMP-D-06 | Linear burn + global 80% warn | D-05 | S |
| IMP-D-07 | Alerts in Today + retainer panel | C-01, D-06 | S |

*Deferred v1.1:* D-08 · D-09.

**Phase D DoD:** §16 gates · retainer burn accurate · time IPC error tests

---

### Phase E — Finance Core

**Calendar target:** weeks 12–13 (1-week ramp with D) · **M3 beta:** 2026-09-05

| ID | Task | Dep | Est |
| -- | ---- | --- | --- |
| IMP-E-01 | Ledger + invoice tables + IPC (**migration v3**); `correction_of` FK; **`created_by` on invoice** | 0b-03 | L |
| IMP-E-02 | Flat tax: `tax_rate` per client + line override + presets | S-02 | S |
| IMP-E-03 | Invoice CRUD, multi-currency, void → reversal; **`rejected` status** | E-01 | L |
| IMP-E-05 | Finance resizable split (persist ratio) | B-01 | M |
| IMP-E-06 | Demo exclusion from totals | E-01 | S |
| IMP-E-07 | Invoice number pattern | E-03 | S |
| IMP-E-08 | Legal entity + FX rate; staleness: **≤30d normal · 31–90d amber · >90d suppress converted totals + banner** | S-02 | M |

*Deferred v1.1:* E-04 partial payments.

**Phase E DoD:** §16 gates · ledger append-only · invoice loop KPI · finance IPC error tests

---

### Phase G — Send, PDF, MCP Studio

**Calendar target:** weeks 14–15 · **Target end:** 2026-09-19

| ID | Task | Dep | Est |
| -- | ---- | --- | --- |
| IMP-G-01 | HTML invoice template + printToPDF; **visual QA in DoD** | E-03 | L |
| IMP-G-02 | PDF to AppData + Drive `00-Admin/invoices/` | G-01 | M |
| IMP-G-03 | Notification router: mailto + wa.me | G-02 | M |
| IMP-G-04 | Approve flow: **`draft` → `approved` → `sent`**; reject → `rejected`; last-used channel per client; **invoice-paid celebration in DoD** | G-03 | M |
| IMP-G-05 | Today Needs send wired | C-04, G-04 | S |
| IMP-G-06 | MCP read-only studio tools + **`get_agent_context_pack({ project_id })`** with token budget | 0b-08, 0-17 | M |
| IMP-G-07 | MCP `create_invoice_draft` → `draft` + `created_by='agent'` → C-12 | E-03, C-12 | M |
| IMP-G-08 | Redacted vs full snapshot export | G-06 | S |

**Phase G DoD:** §16 gates · draft→send loop · agent drafts in Today

---

### Phase F — DAG Pipeline Template

**Calendar target:** weeks 16–17 · **M5:** 2026-10-03 · **After G**

| ID | Task | Dep | Est |
| -- | ---- | --- | --- |
| IMP-F-01b | Hard-code template (`templates/brandMotionWebsite.v1.ts`) | 0-01 | M |
| IMP-F-05 | Unified diff modal → write roadmap + tracker | F-01b | L |
| IMP-F-06 | Swim Lane lanes for new projects | F-01b | L |
| IMP-F-07 | Gate in `gates.ts`; **`mcp-server` completeTask + renderer TaskDetailModal** both call before complete | F-06, 0-03 | M |
| IMP-F-08 | Replace sandbox fixture with template-generated | F-01b, A-09 | S |

**Phase F DoD:** §16 gates · gate enforced MCP + UI · agent loop ≤30s (§13)

---

### Phase R — Release Hardening

**Calendar target:** week 18 · **M6 v1 gate:** 2026-10-10

| ID | Task |
| -- | ---- |
| IMP-R-01 | MCP regression in CI |
| IMP-R-02 | Perf smoke: **`seed:studio --scale=50`** fixture |
| IMP-R-03 | Schema migration upgrade-path test |
| IMP-R-04 | Author + maintain [`docs/release-checklist.md`](docs/release-checklist.md) (from Phase A) |
| IMP-R-05 | Playwright e2e smoke — CI from this task onward |
| IMP-R-06 | **`docs/operator-manual.md`** — ship with v1 |
| IMP-R-07 | **axe-core** in CI on Home + Settings smoke paths (extends A DoD) |

**Phase R DoD:** §16 gates · all milestones · backup restore drill documented in operator manual

**CRM kanban (Phase H):** not v1 — [`docs/v1.1-backlog.md`](docs/v1.1-backlog.md) only.

------

## 16. Phase Quality Gates

Every phase ship requires **all** of:

| Gate | Criteria |
| ---- | -------- |
| **P0 budget** | Zero known P0 bugs open at phase boundary |
| **DoD complete** | All phase DoD checkboxes in §11 |
| **IPC tests** | Every **new** `studio:*` channel in the phase has ≥1 error-path integration test |
| **TypeScript** | `strictNullChecks` + `noUncheckedIndexedAccess` — CI `tsc --noEmit` green |
| **Regression** | MCP `prepare/build/sweep` on `_test` passes |

**Phase-specific (minimum):**

| Phase | Additional gate |
| ----- | --------------- |
| **A** | axe-core automated audit pass on Home + Settings; landmarks; route focus management; `prefers-reduced-motion`; WCAG AA on token palette |
| **0b** | Backup rotation + `integrity_check` on fresh backup |
| **R** | Playwright smoke + axe-core CI; backup restore drill |

**P0 definition:** crash, data loss, MCP regression fail, or blocker preventing core phase outcome.

------

## 12. Recommended Build Order & Milestones

Phases in **execution order**. **F after G** is intentional. Calendar windows allow **1-week ramp overlap**; operator focus is **sequential**.

| Milestone | Phases | Target end | Outcome |
| --------- | ------ | ---------- | ------- |
| **M0** | 0 + 0b | **2026-07-04** | DB, CI, heartbeat-lite, crash-safe migrate |
| **M1** | S + A | **2026-07-25** | Home + seed; **requires IMP-0-14** |
| **M2** | B + C | **2026-08-15** | ★ Studio cockpit alpha |
| **M3** | D + E | **2026-09-05** | ★ Business manager beta |
| **M4** | G | **2026-09-19** | Agent bookkeeper loop |
| **M5** | F | **2026-10-03** | ★ DAG secondary demo |
| **M6** | R | **2026-10-10** | **v1 ship gate** |

**M0 start:** 2026-06-01 · **Duration:** ~18 calendar weeks to M6.

**Execution order:** `0 → 0b → S → A → B → C → D → E → G → F → R`

**Cut-line rule:** Slipping a target date → defer to [`docs/v1.1-backlog.md`](docs/v1.1-backlog.md).

**vs. alternative build order:** See v6.4 note in git history. Calendar windows: 1-week ramp overlap; operator focus sequential.

------

## 13. v1 Success Metrics

| KPI | Target | Measured at |
| --- | ------ | ----------- |
| **Time-to-action** | App open → first useful action ≤ **8s** (≤15 active projects) | Phase C DoD |
| **Invoice loop** | Approve → send → mark sent ≤ **90s**, ≤ **4 clicks** | Phase E/G DoD |
| **Agent loop** | Blocked task → clear decision ≤ **30s** | **Smoke:** Phase C DoD (fixture traces) · **Final:** Phase F DoD |

------

## 14. Document Provenance

| Version | Change |
| ------- | ------ |
| v6.1 | Round 2: calendar targets, heartbeat-lite, SSOT contract, deferrals |
| v6.2 | Round 3: ~18w budget, invoice state machine, migration auto-restore |
| v6.3 | Technical debt review: §15 risks, parser, MCP split, task_index |
| v6.4 | Strategic challenges: dual parser, §4.6, incremental SQLite, agent context pack |
| v6.5 | Quality gates §16, IPC contract, ER diagram, auto-backup, Tailwind+tokens, a11y |

**Next action:** **IMP-0-00** (workspace spike). **Before M1:** IMP-0-14 + IMP-0-18.

------

*End of Product Specification Document & Implementation Plan.*
