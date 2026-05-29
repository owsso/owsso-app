# Owsso OS Architecture Overview

Owsso OS (`owsso-os`) is a tracker-driven desktop and MCP platform evolving into a **studio cockpit** (Product Spec v6.5).

## Three-Location Split

| Location | Role |
| -------- | ---- |
| `C:\dev\owsso-app\` | Code, npm, Electron, MCP (this repo) |
| Drive `03-Projects/` | Project folders, tracker JSON, `.owsso-project.json` |
| `%APPDATA%/Owsso OS/` | Runtime SQLite (`studio.db`), logs, cache, backups |

## npm Workspaces (IMP-0-00)

```
owsso-os/                    # root Electron app
├── packages/
│   ├── studio-types/        # @owsso/studio-types — Zod schemas, gates
│   └── tracker-io/          # @owsso/tracker-io — write queue + agent log rotation
├── mcp-server/              # owsso-os-mcp — MCP stdio + CLI
└── src/                     # Electron main / preload / renderer
```

Each workspace has its own `node_modules` for native deps (e.g. `better-sqlite3` in root only). Run `npm install` at repo root; `npm run build:packages` before `dev` or `build`.

## Core Surfaces

- **Electron app:** tracker visualization + studio business layer (SQLite in AppData)
- **MCP server and CLI:** tracker operations + future studio read tools (Phase G)
- **Script layer:** bootstrap, parser, backup, validation
- **Profile manifest:** Owsso tracker and docs resolution

## Data SSOT

| Domain | Source |
| ------ | ------ |
| Tasks + agent state | `owsso-tracker.json` per project (Drive) |
| Clients, projects, finance | `studio.db` (AppData) |
| Parser routing | `{project}/.owsso-project.json` |

See [IPC Contract](ipc-contract.md) · [Round 4 Decisions](decisions/round-4.md)

## Parser Dual Pipeline (IMP-0-14)

```
.owsso-project.json → parser_version
  ├─ 1 → parsing/profiles/aci-talkstore.ts (legacy markdown)
  └─ 2 → parsing/profiles/template-pipeline.ts (TS template — Phase F)
```

## Key Docs

- [Public Boundary](public-boundary.md)
- [Profiles](profile-system-design.md)
- [IPC Contract](ipc-contract.md)
- [v1.1 Backlog](v1.1-backlog.md)
- [Skill → MCP Tool Map](skill-tool-map.md)
- [Troubleshooting](troubleshooting.md)
