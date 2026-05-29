# Owsso OS Profiles

Owsso OS uses a profile system so the same app, MCP server, and
scripts can work across different project conventions without changing the
platform identity.

## What A Profile Does

A profile tells the platform:
- which project root to use
- which tracker filename to read or create
- which docs are expected in the project
- which parser profiles are allowed for script-side writes

A profile is not a tracker file, a UI preference bundle, or a parser by itself.

## Current Profile

### `owsso`

The default profile for Owsso OS projects.

Defaults:
- project root from `OWSSO_PROJECT_ROOT`
- tracker file `owsso-tracker.json`
- roadmap doc `docs/roadmap.md`
- checklist doc `docs/submission-checklist.md`
- manifesto doc `project_manifesto.md` (with `docs/manifesto.md` as fallback)
- public CLI alias `owsso-os`

Parser contract:
- markdown commands use parser profile `owsso`
- tracker generation requires `docs/roadmap.md`
- tracker metadata is stamped as `owsso-markdown:owsso`

Legacy compatibility:
- tracker filename `command-center-tracker.json` is recognized for migration

## Resolution Order

Runtime, MCP, bootstrap, and scripts resolve the active profile in the same
order:

1. `OWSSO_PROFILE`
2. explicit local config written by bootstrap
3. inference from `OWSSO_PROJECT_ROOT` when no explicit profile exists

Fresh external installs should always use an explicit profile.

## Tracker And Doc Resolution

Each profile defines:
- a primary tracker filename
- accepted compatibility filenames
- the default roadmap/task source path
- the default checklist doc path
- the default manifesto doc path

That keeps the Electron app, MCP tools, bootstrap flow, and parser scripts in
sync.

## Parser Safety Rules

Script-side writes follow these rules:
- parser profile and consumer profile must be compatible
- source-doc selection must be explicit for the command being run
- backup-before-write happens when tracker content changes
- dry-run never writes or creates backups

These rules apply before any script mutates a tracker file.

## Public Usage

For a fresh external project:
- use `OWSSO_PROFILE=owsso`
- use `npm run bootstrap -- --project /absolute/path/to/project`
- inspect the result with `npm run tracker:guard:status`
- dry-run the parser before writing

## Related Docs

- [Architecture Overview](architecture-overview.md)
- [Public Boundary](public-boundary.md)
- [Public Naming](public-naming.md)
- [Task Workflow](task-workflow.md)
- [Troubleshooting](troubleshooting.md)
