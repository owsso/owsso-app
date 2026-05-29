# Owsso OS — Local App

Fork of Owsso OS. Project data lives on Google Drive under `- owsso-os/03-Projects/`.

## Quick start

```powershell
cd C:\dev\owsso-app
npm install
cd mcp-server; npm install; npm run build; cd ..
npm run tracker:parse:project-tasks
npm run dev
```

`.env` (already configured):

```text
OWSSO_PROJECT_ROOT=h:\My Drive\owsso\-   owsso-os\03-Projects\_test
OWSSO_PROJECTS_ROOT=h:\My Drive\owsso\-   owsso-os\03-Projects
```

## MCP (Antigravity / Cursor)

**Configured** in:

- Cursor (workspace): `h:\My Drive\owsso\.cursor\mcp.json`
- Cursor (global): `C:\Users\owsso_sw525um\.cursor\mcp.json`
- Antigravity / VS Code: `h:\My Drive\owsso\.vscode\mcp.json`

Server: `node C:\dev\owsso-app\mcp-server\dist\index.js`  
Env: loaded from `C:\dev\owsso-app\.env`

**After editing config:** reload MCP in Cursor (Settings → MCP → restart `owsso-os`) or restart the IDE.

Tools appear as `mcp__owsso-os__*` or legacy `mcp__owsso-os__*` depending on client.

Test in terminal:

```powershell
cd C:\dev\owsso-app\mcp-server
node dist/cli.js get-next-actionable-tasks --limit 3
node dist/cli.js get-task-context owsso_studio_agent_test_001
```

## Owsso agents

23 studio skills → agents via:

```powershell
npm run sync:owsso-agents
```

Roadmap tag: `@agent:brand-assessment` (see `_test/docs/roadmap.md` WEEK 3).

Prepare routing: see `.claude/commands/prepare.md` (studio agents skip Explorer+Researcher).

## Profiles

- `generic` — default
- `owsso` — manifesto at `project_manifesto.md` (`profiles/owsso/manifest.json`)

## Windows note

`postinstall` bash patch is macOS-only; safe to ignore on Windows.
