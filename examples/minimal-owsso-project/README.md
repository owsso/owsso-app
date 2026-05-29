# Owsso OS Example Project

This is the smallest public example project for Owsso OS (`owsso-os`).

It is intentionally simple:
- local-file based
- uses the `owsso` profile path
- demonstrates bootstrap, parser, tracker, and dashboard flow

## Files

- `docs/roadmap.md`
- `docs/submission-checklist.md`
- `docs/manifesto.md`

## Bootstrap Flow

From the `owsso-os` repo root:

```bash
npm run bootstrap -- --project ./examples/minimal-owsso-project
```

That generates `.env` with:
- `OWSSO_PROFILE=owsso`
- `OWSSO_PROJECT_ROOT` pointed at this example project
- `OWSSO_TASKS_DOC=docs/roadmap.md`
- default doc paths for checklist and manifesto

If you want to inspect the generated env first, add `--output-env-file /tmp/owsso.env`.

## Parser + Tracker Flow

1. Run `npm run tracker:guard:status`.
2. Dry-run the parser before any write:

```bash
npm run tracker:parse:project-tasks:dry-run
```

The dry-run output should include `Parser/source pairing: owsso-markdown:owsso`.
The Owsso OS path always reads `docs/roadmap.md` as the task source for the tracker.

3. Write the tracker:

```bash
npm run tracker:parse:project-tasks
```

4. Start the desktop app.

The tracker written by this path is stamped with `parser_id=owsso-markdown` and `parser_profile=owsso`.
