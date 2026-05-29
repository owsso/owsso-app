# Release checklist — Owsso OS v1

Maintained for Phase R (IMP-R-04). Automation links map each gate to CI scripts.

## Phase A — Home shell

- [x] `npm run ci` green (packages, typecheck, vitest, a11y, seed/bootstrap/backup checks)
- [x] `npm run build` produces Electron bundle (`out/main`, `out/renderer`)
- [x] Home grid loads with demo seed (`npm run seed:studio` or auto-seed on first launch)
- [x] Live demo filter hides `is_demo=1` projects
- [x] Settings “Show demo data” master toggle persists and reloads grid
- [x] Projects root setup writes `OWSSO_PROJECTS_ROOT` to `.env` via folder picker
- [x] Client slide-over: Esc, outside click, focus trap, close button
- [x] Keyboard nav: ⌘0–5 tabs, ⌘, Settings, sidebar arrow keys
- [x] axe-core pass on Home + Settings (`npm run test:a11y` + `npm run test:e2e:a11y`)
- [x] Token contrast WCAG AA (`tests/token-contrast.test.ts`)

## Phase R — Release hardening

- [x] MCP regression on legacy profile (`npm run check:mcp-regression`)
- [x] Scale perf smoke — Today time-to-action < 8s at `scale=50` (`npm run check:seed-studio-perf`)
- [x] Schema migration v1→v5 upgrade path (`tests/studio-migrations.test.ts`)
- [x] Studio DB backup + restore drill (`npm run check:studio-backup`)
- [x] Playwright smoke paths (`npm run test:e2e`)
- [x] Playwright axe-core on Home + Settings (`e2e/a11y.spec.ts`)
- [ ] Signed installer / notarization (platform-specific — operator action)

## Pre-release operator actions

- [ ] Run full `npm run ci:release` on a clean Windows machine
- [ ] Verify Drive sync + `_test` project against live `OWSSO_PROJECTS_ROOT`
- [ ] Export diagnostic zip from Settings → Diagnostics

## Sign-off

| Role | Name | Date |
| ---- | ---- | ---- |
| Operator | | |
| Build | | |

## CI command map

| Gate | Command |
| ---- | ------- |
| Unit + integration | `npm run test` |
| Accessibility (jsdom) | `npm run test:a11y` |
| MCP workflow | `npm run check:mcp-regression` |
| Perf smoke | `npm run check:seed-studio-perf` |
| Migrations | `vitest run tests/studio-migrations.test.ts` |
| Backup drill | `npm run check:studio-backup` |
| Playwright smoke + axe | `npm run test:e2e` |
| Full release CI | `npm run ci:release` |
