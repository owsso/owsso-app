/** Maps task tag semantics to canonical agent ids — colors come from Agent Roster tokens. */

export const DOMAIN_ROSTER_AGENT: Record<string, string> = {
  foundation: 'claude_code',
  product_engines: 'codex',
  merchant_facing: 'researcher',
  ship_and_operate: 'explorer',
  backend: 'claude_code',
  data: 'claude_code',
  schema: 'claude_code',
  compliance: 'milestone-compliance-auditor',
  ops: 'claude_code',
  observability: 'claude_code',
  product_ops: 'codex',
  autopilot: 'codex',
  attribution: 'researcher',
  scoring: 'codex',
  llm_scoring: 'codex',
  frontend: 'researcher',
  quality: 'auditor',
  launch: 'explorer',
  launch_gtm: 'explorer',
  testing: 'milestone-ux-auditor',
  performance: 'researcher',
  shopify_review: 'milestone-compliance-auditor',
  review_ui: 'milestone-ux-auditor',
  review_ux: 'milestone-ux-auditor',
  review_backend: 'auditor',
}

export const EXEC_MODE_ROSTER_AGENT: Record<string, string> = {
  agent: 'auditor',
  pair: 'codex',
  human: 'owsso',
}

export const COMPLEXITY_ROSTER_AGENT: Record<string, string> = {
  small: 'codex',
  medium: 'claude_code',
  large: 'researcher',
  architectural: 'auditor',
}

export const TAG_STEP_AGENT = 'researcher'
export const TAG_PARALLEL_AGENT = 'explorer'

export const AUDIT_PASS_AGENT = 'claude_code'
export const AUDIT_FAIL_AGENT = 'auditor'
