# Owsso OS MCP Server

This package contains the MCP server and CLI for Owsso OS (`owsso-os`).

## Current Status

- Public platform name: `Owsso OS`
- Package name: `owsso-os-mcp`
- CLI binary: `owsso-os`
- MCP tool namespace: `mcp__owsso-os__*`

## Build

```bash
npm install
npm run build
```

## CLI

After building, you can inspect the local CLI help with:

```bash
node dist/cli.js help
```

When the package is linked or installed:

```bash
owsso-os help
```

## Configuration

The MCP server reads Owsso OS configuration from environment variables:

- `OWSSO_PROFILE=owsso`
- `OWSSO_PROJECT_ROOT`
- `OWSSO_TRACKER_FILE`
- `OWSSO_TASKS_DOC`

See the root `.env.example` for the full list.
