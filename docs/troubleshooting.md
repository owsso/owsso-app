# Owsso OS Troubleshooting

## Bootstrap wrote the wrong project root

- Re-run `npm run bootstrap -- --project /absolute/path/to/project`.
- Use `--output-env-file /tmp/owsso.env` if you want to inspect the generated config before replacing `.env`.
- Run `npm run tracker:guard:status` to confirm the resolved project root, profile, and tracker path.

## Bootstrap is running against an empty repo

- For the `owsso` profile, bootstrap scaffolds starter versions of:
  - `docs/roadmap.md`
  - `docs/manifesto.md`
- Replace the starter roadmap tasks with your real milestone plan before serious build work.

## The parser is targeting the wrong tracker file

- Check `OWSSO_TRACKER_FILE` in `.env`.
- Run `npm run tracker:guard:status`.
- The expected default is `owsso-tracker.json`.
- Legacy filename `command-center-tracker.json` is still recognized for migration.

## The parser fails with a parser/profile mismatch

- In `scripts/parse-markdown.mjs`, `--profile` means parser profile, not consumer profile.
- Owsso OS uses parser profile `owsso` and stamps `owsso-markdown:owsso`.
- Keep `OWSSO_PROFILE=owsso` and use `npm run tracker:parse:project-tasks`.
- If a tracker was created before the rebrand, rerun `npm run tracker:parse:project-tasks:dry-run` and then `npm run tracker:parse:project-tasks` to restamp it.

## Script writes are blocked

- Set `OWSSO_ALLOW_TRACKER_WRITES=false` to block writes explicitly.
- Dry-run first with `npm run tracker:parse:project-tasks:dry-run`.

## The example project does not work

- Run `npm run bootstrap -- --project /absolute/path/to/this-repo/examples/minimal-owsso-project`.
- Confirm `examples/minimal-owsso-project/docs/roadmap.md` exists.
- Run `npm run tracker:guard:status`.
- Run `npm run tracker:parse:project-tasks:dry-run`.
- Confirm the dry-run output includes `Parser/source pairing: owsso-markdown:owsso`.
- If that succeeds, run `npm run tracker:parse:project-tasks`.

## CLI naming

- `owsso-os` is the CLI binary for the MCP server package.
