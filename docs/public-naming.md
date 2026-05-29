# Owsso OS Naming

This document defines the public naming surface for Owsso OS (`owsso-os`).

## Public Platform Name

Display name:
- `Owsso OS`

Slug and public machine name:
- `owsso-os`

Use `owsso-os` as the public-facing platform and repo name in:
- README copy
- onboarding docs
- example walkthroughs
- architecture and boundary docs
- CLI help and MCP package descriptions
- app window and dev-shell display copy

## Environment Keys

Owsso OS uses `OWSSO_*` configuration keys:

- `OWSSO_PROFILE=owsso`
- `OWSSO_PROJECT_ROOT`
- `OWSSO_TRACKER_FILE`
- `OWSSO_TASKS_DOC`
- `OWSSO_CHECKLIST_DOC`
- `OWSSO_MANIFESTO_DOC`

## Tracker and Parser Identity

- Default tracker file: `owsso-tracker.json`
- Legacy tracker filename `command-center-tracker.json` is recognized for migration
- Parser identity: `owsso-markdown:owsso`
- MCP tool namespace: `mcp__owsso-os__*`
- CLI binary: `owsso-os`

## Safe Usage

- New installs should follow the `owsso` profile path and `OWSSO_*` configuration.
- New installs should use `npm run tracker:parse:project-tasks`, which reads `docs/roadmap.md`.
- Package ids use `owsso-os` and `owsso-os-mcp`.

## Related Docs

- [README](../README.md)
- [Public Boundary](public-boundary.md)
- [Architecture Overview](architecture-overview.md)
