# Owsso OS — Operator Manual

Shipped with v1 (IMP-R-06). This guide covers day-to-day operation, environment configuration, backup/restore, and troubleshooting.

## What Owsso OS is

Owsso OS is an Electron desktop app plus MCP server that orchestrates tracker-driven creative and code projects. Studio data (clients, projects, invoices, time) lives in a local SQLite database. Per-project task state lives in `owsso-tracker.json` on your Drive projects root.

## Directory layout

```
03-Projects/                 ← OWSSO_PROJECTS_ROOT (your Drive sync folder)
  Client/
  Personal/
  _test/                     ← legacy MCP regression project (optional)
  Personal/_sandbox/         ← demo sandbox partition

%APPDATA%/Owsso OS/          ← application userData (Windows)
  data/
    studio.db                ← Studio SQLite database
    invoices/                ← generated PDF cache
  backups/                   ← studio.db snapshots (IPC create)
  logs/
  cache/
```

## Environment variables (`.env` in repo or app root)

| Variable | Purpose |
| -------- | ------- |
| `OWSSO_PROJECTS_ROOT` | Absolute path to your `03-Projects` folder |
| `OWSSO_STUDIO_DB_PATH` | Optional override for `studio.db` (used in tests/CI) |
| `OWSSO_PROFILE` | Consumer profile id (`owsso`) |
| `OWSSO_ALLOW_TRACKER_WRITES` | Set `true` to allow MCP tracker mutations |

After changing `.env`, restart the app so the main process reloads paths.

## First launch checklist

1. Open **Settings → Profile** and choose your `03-Projects` folder (writes `OWSSO_PROJECTS_ROOT`).
2. Run `npm run seed:studio` once if Home shows no demo data (or use **Settings → Diagnostics → seed** when exposed).
3. Toggle **Settings → Profile → Show demo data** to preview the design-time grid.
4. Open a real project folder via **Home → project card** or the legacy onboarding flow for tracker-backed tabs.

## Studio database backup and restore

### Automated drill (verified in CI)

```bash
npm run check:studio-backup
```

This script seeds a temp database, creates a SQLite backup, mutates the live file, restores from backup, and verifies `integrity_check` plus row contents.

### Manual backup (in-app)

Studio IPC (Settings integrations / future UI):

- `studio:backup:create` — checkpoints WAL, copies `studio.db` to `%APPDATA%/Owsso OS/backups/studio-<label>-<timestamp>.db`, runs `integrity_check`.
- `studio:backup:list` — lists available backup files.
- `studio:backup:restore` — closes DB handle, replaces live DB from backup, re-runs migrations, emits `studio:changed`.

**Operator procedure**

1. Quit other Owsso OS windows (single writer).
2. Invoke backup create (Diagnostics or MCP when wired).
3. Confirm backup path appears under `backups/` and `integrity_check` passes.
4. To restore: call `studio:backup:restore` with the backup path, then relaunch the app.

### Manual file-level backup

1. Close Owsso OS completely.
2. Copy `%APPDATA%/Owsso OS/data/studio.db` (+ `-wal`/`-shm` if present) to safe storage.
3. Restore by copying back and deleting `-wal`/`-shm` sidecars before relaunch.

Tracker JSON backups (separate from Studio DB) rotate automatically on write — see `scripts/check-backup-behavior.mjs`.

## Seeding and performance testing

```bash
# Default demo seed (10 clients, 10 projects)
npm run seed:studio

# Scale fixture for perf smoke (500 projects, ~1000 tasks)
npm run seed:studio -- --scale=50

# Verify Today cockpit query budget (< 8s)
npm run check:seed-studio-perf
```

## MCP operator workflow

The MCP server (`owsso-os-mcp`) exposes the same tools as the `owsso-os` CLI.

Regression gate (legacy `_test` profile):

```bash
npm run check:mcp-regression
```

Typical session commands (see `AGENTS.md`):

- `next` / `get-next-actionable-tasks`
- `prepare M<N> <tier>` / `bulk-prepare`
- `build T<id>` / `complete-task`
- `audit M<N>`

Template pipeline projects use `parser_version: 2` in `.owsso-project.json`. Legacy Talkstore/ACI projects use `parser_version: 1`.

## Keyboard shortcuts

| Shortcut | Action |
| -------- | ------ |
| ⌘/Ctrl+0 | Home |
| ⌘/Ctrl+1 | Business |
| ⌘/Ctrl+2–5 | Project tabs (Swim Lane, Task Board, Agent Hub, Calendar) |
| ⌘/Ctrl+, | Settings |
| ⌘/Ctrl+K | Search palette |
| ? | Help overlay |

## Troubleshooting

### Home shows “Choose projects root”

Set `OWSSO_PROJECTS_ROOT` to an existing folder in `.env` or use Settings → Profile picker.

### Task Board empty

Open a project folder with `docs/roadmap.md` and `owsso-tracker.json`, or run **Generate tracker** from onboarding.

### MCP `complete_task` rejected

Phase F dependency gates block completion when precursors are incomplete or blocked. Finish upstream tasks first.

### Studio DB locked / corrupt

1. Close the app.
2. Restore latest backup from `backups/`.
3. Run `npm run check:studio-backup` to validate tooling.
4. If needed, delete `-wal`/`-shm` sidecars and reopen.

### Slow Today cockpit

Run `npm run check:seed-studio-perf` locally. If over 8s, reduce demo scale or archive old demo rows (`Settings → purge demo data`).

## Release verification

Before shipping a build:

```bash
npm run ci:release
```

See [release-checklist.md](./release-checklist.md) for the full gate list and sign-off table.

## Support references

- Architecture: `docs/architecture-overview.md`
- IPC contract: `docs/ipc-contract.md`
- Task workflow: `docs/task-workflow.md`
- Troubleshooting index: `docs/troubleshooting.md`
