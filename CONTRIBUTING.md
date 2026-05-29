# Contributing to Owsso OS

Thanks for contributing to Owsso OS (`owsso-os`).

Please keep contributions focused, reviewable, and aligned with the Owsso profile model.
If you are reporting a security issue, do not use a public issue or pull request. Follow [SECURITY.md](SECURITY.md) instead.
All contributors are expected to follow [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

## Local Setup

Install the root app dependencies and the MCP package dependencies:

```bash
npm install
cd mcp-server && npm install && cd ..
```

Use the external example project for validation:

```bash
OWSSO_PROFILE=owsso npm run bootstrap -- \
  --project /absolute/path/to/this-repo/examples/minimal-owsso-project
```

Before writing any tracker data, inspect the resolved profile and target tracker path:

```bash
npm run tracker:guard:status
```

Prefer dry runs before real writes:

```bash
npm run tracker:parse:project-tasks:dry-run
```

## Repo Structure

- `src/main/` — Electron main process, IPC handlers, path resolution, parser entrypoints
- `src/preload/` — Electron bridge for the renderer
- `src/renderer/` — React UI, Zustand store, taskboard/swimlane views
- `mcp-server/` — MCP stdio server, CLI, tracker utilities
- `scripts/` — bootstrap, parser, guard, and validation helpers
- `docs/` — architecture and workflow documentation
- `examples/` — minimal external example project

## Running The App And MCP Builds

Start the Electron app in development mode:

```bash
npm run dev
```

Build the Electron app bundle:

```bash
npm run build
```

Build the MCP package:

```bash
cd mcp-server
npm run build
```

If your change affects profile resolution, bootstrap, parser selection, or write guards, run the script-side validation set before you open a PR:

```bash
npm run check:validation
```

## Testing Safely

- Prefer `examples/minimal-owsso-project/` for fresh-install validation.
- Run `npm run tracker:guard:status` first so you know exactly which root and tracker path the scripts will target.
- Use dry-run parser commands before any write command.
- Do not bypass the tracker write guard unless you explicitly mean to write to a real tracker. `OWSSO_ALLOW_TRACKER_WRITES=true` is an override, not a normal workflow.

## Docs Standards

- Lead with the platform identity: Owsso OS / `owsso-os`.
- Keep docs explicit about env vars, tracker filenames, and source document paths.
- If the change is user-visible, add or update a release note under `docs/releases/`.

## Pull Requests

- Keep one logical change per pull request.
- Include the scope, affected surfaces, validation performed, and rollback notes in the PR body.
- Link issues or planning docs when the change is part of a larger transition.
