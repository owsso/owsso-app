# Skill → MCP Tool Map

> IMP-0-17 — maps Cursor/repo skills to Owsso OS MCP tools.
> Studio DB writes: **`create_invoice_draft` only**. Tracker writes use existing task tools.

| Skill / convention | MCP tool(s) | Write target |
| ------------------ | ----------- | ------------ |
| Owsso operator `next` | `get_next_actionable_tasks` | read-only |
| Owsso operator `prepare` | `start_task`, explorer/researcher via Task | tracker JSON |
| Owsso operator `build` | `complete_task`, `submit_audit` | tracker JSON |
| Owsso operator `sweep` | `claim_next_task`, wave tools | tracker JSON |
| Owsso operator `audit` | `submit_milestone_audit` | tracker JSON |
| invoice-tracker (legacy) | `create_invoice_draft` (Phase G) | studio.db |
| Task context | `get_task_context` | read-only |
| Agent context pack (Phase G) | `get_agent_context_pack({ project_id })` | read-only |
| Today dashboard (Phase C) | `get_today_payload` | read-only |
| Retainer burn (Phase G) | `get_retainer_burn` | read-only |

## Boundaries

- **Tracker JSON:** all `start_task`, `complete_task`, `block_task`, etc. — via tracker write queue
- **Studio SQLite:** read tools + `create_invoice_draft` only in v1
- **Drive ledger JSON:** deprecated — do not write `01-Global-HQ/Invoices-Ledger/` in new work
