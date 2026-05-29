# MCP regression fixture (IMP-R-01)

Minimal legacy parser profile used by `npm run check:mcp-regression`.

- `parser_version: 1` — exercises the legacy markdown pipeline alongside template v2 projects.
- `docs/roadmap.md` — two milestones with chained subtasks for sweep/prepare/build gates.

Set `OWSSO_PROJECT_ROOT` to this folder when running MCP CLI checks in CI.
