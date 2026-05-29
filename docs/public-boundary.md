# Owsso OS Public Boundary

This document defines the public platform boundary for Owsso OS (`owsso-os`).

## Boundary Statement

Owsso OS (`owsso-os`) is the platform identity for tracker-driven project orchestration.

That means:
- Owsso OS naming, env keys, and CLI surfaces are the public contract.
- New platform work should use `OWSSO_*` configuration and the `owsso` profile.
- Legacy filenames such as `command-center-tracker.json` remain recognized for migration only.

## Stable Public Platform Surface

The platform surface that other projects can rely on is:
- A project-root-based tracker model with a JSON state file.
- Script-side parser entrypoints under `package.json` and `scripts/*`.
- Public parser alias names such as `tracker:parse:project-tasks`.
- The `owsso-os` CLI alias in the MCP package.
- The Electron dashboard and MCP server as tracker consumers.
- Configuration keys: `OWSSO_PROJECT_ROOT`, `OWSSO_TRACKER_FILE`, `OWSSO_TASKS_DOC`, `OWSSO_CHECKLIST_DOC`, `OWSSO_MANIFESTO_DOC`.
- Profile-stamped parser metadata written into `tracker.project`.

Current markdown-parser contract:
- `OWSSO_PROFILE=owsso` is the consumer-profile switch.
- The markdown path runs under parser profile `owsso` and stamps `owsso-markdown:owsso`.
- Public installs require `docs/roadmap.md` as the task source.

## Platform Responsibilities

Platform responsibilities:
- define the tracker schema and mutation semantics
- provide parser, CLI, dashboard, and MCP surfaces
- validate profile/source pairing before script-side writes
- preserve migration paths for legacy tracker filenames

## Rules For New Work

- Do not introduce docs that present legacy command-center or TalkStore names as the product identity.
- Use `OWSSO_*` env keys and `mcp__owsso-os__*` tool names in new operator docs.
- Treat legacy filenames and env keys as migration-only compatibility, not the primary onboarding path.
