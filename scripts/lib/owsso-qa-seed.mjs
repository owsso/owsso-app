/**
 * Owsso-themed QA matrix and review sessions for design/product projects.
 */

import { daysAgo, OPERATOR } from './design-enrich.mjs'

function uc(id, name, opts = {}) {
  return {
    id,
    name,
    task: opts.task || 'verify',
    scope: opts.scope || 'deliverable',
    built: opts.built !== false,
    test_prompt: opts.test_prompt || `Verify: ${name}`,
    agent_status: opts.agent_status || 'untested',
    agent_tested_at: opts.agent_tested_at || null,
    agent_notes: opts.agent_notes || null,
    operator_status: opts.operator_status || 'untested',
    operator_tested_at: opts.operator_tested_at || null,
    operator_notes: opts.operator_notes || null,
    review_fix_id: opts.review_fix_id || null,
  }
}

export const OWSSO_QA_FULL = {
  groups: [
    {
      id: 'brand_deliverables',
      name: 'Brand Deliverables',
      use_cases: [
        uc('logo_exports', 'Logo exports (SVG, PNG, PDF)', { agent_status: 'pass', operator_status: 'pass', agent_tested_at: daysAgo(2), operator_tested_at: daysAgo(1) }),
        uc('color_contrast', 'Color system meets WCAG AA', { agent_status: 'pass', operator_status: 'pass', agent_tested_at: daysAgo(2), operator_tested_at: daysAgo(1) }),
        uc('typography_scale', 'Type scale documented', { agent_status: 'pass', operator_status: 'untested', agent_tested_at: daysAgo(3) }),
        uc('guidelines_pdf', 'Guidelines PDF complete', { agent_status: 'untested', operator_status: 'untested' }),
        uc('social_templates', 'Social template grid exported', { agent_status: 'fail', operator_status: 'untested', agent_tested_at: daysAgo(1), agent_notes: 'Missing 9:16 variant' }),
      ],
    },
    {
      id: 'client_approval',
      name: 'Client Approval',
      use_cases: [
        uc('strategy_signoff', 'Strategy direction signed off', { agent_status: 'pass', operator_status: 'pass', agent_tested_at: daysAgo(5), operator_tested_at: daysAgo(4) }),
        uc('identity_signoff', 'Identity lock approved', { agent_status: 'pass', operator_status: 'pass', agent_tested_at: daysAgo(3), operator_tested_at: daysAgo(2) }),
        uc('revision_budget', 'Revision budget tracked', { agent_status: 'pass', operator_status: 'pass', agent_tested_at: daysAgo(2), operator_tested_at: daysAgo(2) }),
        uc('feedback_logged', 'Client feedback in project_ops', { agent_status: 'untested', operator_status: 'untested' }),
      ],
    },
    {
      id: 'app_quality',
      name: 'App Quality',
      use_cases: [
        uc('auth_flow', 'Auth flow complete', { agent_status: 'pass', operator_status: 'pass', agent_tested_at: daysAgo(4), operator_tested_at: daysAgo(3) }),
        uc('offline_mode', 'Offline mode verified', { agent_status: 'fail', operator_status: 'untested', agent_tested_at: daysAgo(2), agent_notes: 'Sync conflict on reconnect' }),
        uc('ipc_contract', 'IPC contract stable', { agent_status: 'pass', operator_status: 'pass', agent_tested_at: daysAgo(3), operator_tested_at: daysAgo(2) }),
        uc('file_watcher', 'Tracker file watcher reliable', { agent_status: 'pass', operator_status: 'pass', agent_tested_at: daysAgo(1), operator_tested_at: daysAgo(1) }),
        uc('mcp_tools', 'MCP tools respond correctly', { agent_status: 'pass', operator_status: 'untested', agent_tested_at: daysAgo(1) }),
        uc('windows_build', 'Windows build packages cleanly', { agent_status: 'untested', operator_status: 'untested' }),
      ],
    },
    {
      id: 'launch_readiness',
      name: 'Launch Readiness',
      use_cases: [
        uc('handoff_doc', 'Handoff documentation complete', { agent_status: 'untested', operator_status: 'untested' }),
        uc('asset_archive', 'Asset archive to client DAM', { agent_status: 'untested', operator_status: 'untested' }),
        uc('invoice_ready', 'Final invoice line items ready', { agent_status: 'pass', operator_status: 'untested', agent_tested_at: daysAgo(1) }),
        uc('case_study', 'Case study draft in _agent/', { agent_status: 'untested', operator_status: 'untested' }),
      ],
    },
  ],
}

export const OWSSO_QA_MINIMAL = {
  groups: [
    {
      id: 'platform_smoke',
      name: 'Platform Smoke',
      use_cases: [
        uc('profile_resolve', 'Profile resolves correctly', { agent_status: 'pass', operator_status: 'pass', agent_tested_at: daysAgo(1), operator_tested_at: daysAgo(1) }),
        uc('parser_dry_run', 'Parser dry-run succeeds', { agent_status: 'pass', operator_status: 'untested', agent_tested_at: daysAgo(2) }),
        uc('mcp_list_tools', 'MCP lists tools', { agent_status: 'untested', operator_status: 'untested' }),
      ],
    },
  ],
}

export const OWSSO_QA_MIXED = {
  groups: [
    ...OWSSO_QA_FULL.groups.slice(0, 2),
    {
      id: 'motion_deliverables',
      name: 'Motion Deliverables',
      use_cases: [
        uc('hero_loop', 'Hero loop exports (MP4 + Lottie)', { agent_status: 'pass', operator_status: 'pass', agent_tested_at: daysAgo(2), operator_tested_at: daysAgo(1) }),
        uc('social_cuts', 'Social cut-downs delivered', { agent_status: 'pass', operator_status: 'untested', agent_tested_at: daysAgo(1) }),
        uc('motion_guidelines', 'Motion usage guidelines', { agent_status: 'untested', operator_status: 'untested' }),
      ],
    },
    OWSSO_QA_FULL.groups[2],
  ],
}

/**
 * Build review sessions with checklist items and optional task-linked fixes.
 */
export function buildReviewSessions(config, taskIds = []) {
  const sessions = config.sessions || []
  return sessions.map((s, i) => {
    const checklist = (s.checklist || []).map((label, ci) => ({
      label,
      done: ci < (s.checklistDone || 0),
      checked_at: ci < (s.checklistDone || 0) ? daysAgo(s.checkedDaysAgo?.[ci] ?? 4 - ci) : null,
    }))

    const fixes = (s.fixes || []).map((fix, fi) => ({
      label: fix.label,
      severity: fix.severity || 'major',
      task_id: fix.taskId || taskIds[fi % taskIds.length] || null,
      created_at: daysAgo(fix.daysAgo ?? 3),
    }))

    return {
      id: s.id || `review_${i + 1}`,
      lane: s.lane || 'ui',
      title: s.title,
      status: s.status || 'in_progress',
      area: s.area || s.title,
      checklist,
      fixes,
      priority: s.priority || 'P1',
      source: s.source || 'design-review',
      created_at: daysAgo(s.createdDaysAgo ?? 7),
      updated_at: daysAgo(s.updatedDaysAgo ?? 1),
    }
  })
}

export const HELIO_REVIEW_CONFIG = {
  sessions: [
    {
      id: 'review_swim_lane_ui',
      lane: 'ui',
      title: 'Swim Lane UI Review',
      status: 'in_progress',
      area: 'Swim Lane',
      checklistDone: 3,
      checklist: ['Phase bands align with tracker', 'Milestone nodes draggable', 'Audit rings visible', 'QA hub node renders', 'Checklist strip populated'],
      checkedDaysAgo: [5, 4, 2],
      fixes: [
        { label: 'Phase band colors hardcoded — bind to schedule.phases', severity: 'major', daysAgo: 2 },
        { label: 'QA hub empty when no review_sessions', severity: 'minor', daysAgo: 4 },
      ],
    },
    {
      id: 'review_task_board_ux',
      lane: 'ux',
      title: 'Task Board UX Review',
      status: 'in_progress',
      area: 'Task Board',
      checklistDone: 2,
      checklist: ['All kanban columns populated', 'Task detail modal shows prompt layer', 'Checklist section per milestone', 'Drag between columns persists'],
      fixes: [{ label: 'Blocked tasks need clearer visual treatment', severity: 'major', daysAgo: 1 }],
    },
    {
      id: 'review_mcp_backend',
      lane: 'backend',
      title: 'MCP + Tracker Backend',
      status: 'done',
      area: 'MCP Server',
      checklistDone: 4,
      checklist: ['get-next-actionable-tasks works', 'Tracker write creates backup', 'Profile resolution stable', 'Agent roster merges correctly'],
      checkedDaysAgo: [8, 7, 6, 5],
      fixes: [],
    },
    {
      id: 'review_agent_hub',
      lane: 'ux',
      title: 'Agent Hub Activity Feed',
      status: 'not_started',
      area: 'Agent Hub',
      checklistDone: 0,
      checklist: ['Log grouped by day', 'Active agents highlighted', 'Context injection preview accurate'],
      fixes: [{ label: 'Feed sparse with <5 log entries', severity: 'critical', daysAgo: 0 }],
    },
  ],
}

export const NORTHWIND_REVIEW_CONFIG = {
  sessions: [
    {
      id: 'review_brand_app_coherence',
      lane: 'ui',
      title: 'Brand ↔ App Coherence',
      status: 'in_progress',
      area: 'Design System',
      checklistDone: 2,
      checklist: ['Tokens match guidelines PDF', 'Logo usage consistent in app', 'Typography scale aligned'],
      fixes: [{ label: 'Primary blue differs between Figma and app', severity: 'major', daysAgo: 2 }],
    },
    {
      id: 'review_driver_ux',
      lane: 'ux',
      title: 'Driver UX Field Test',
      status: 'in_progress',
      area: 'Mobile App',
      checklistDone: 1,
      checklist: ['One-thumb reach on dashboard', 'High contrast in sunlight', 'Offline queue visible'],
      fixes: [
        { label: 'Tap targets below 44px on settings', severity: 'critical', daysAgo: 1 },
        { label: 'Loading state missing on sync', severity: 'minor', daysAgo: 3 },
      ],
    },
    {
      id: 'review_api_backend',
      lane: 'backend',
      title: 'API Integration Audit',
      status: 'done',
      area: 'Backend',
      checklistDone: 3,
      checklist: ['Auth token refresh works', 'Offline sync conflict resolved', 'Error states handled'],
      checkedDaysAgo: [6, 5, 4],
    },
  ],
}

export function applyQAAndReviews(state, profile) {
  if (profile.qaLevel === 'full') {
    state.qa = structuredClone(OWSSO_QA_FULL)
  } else if (profile.qaLevel === 'mixed') {
    state.qa = structuredClone(OWSSO_QA_MIXED)
  } else if (profile.qaLevel === 'minimal') {
    state.qa = structuredClone(OWSSO_QA_MINIMAL)
  }

  if (profile.reviewConfig) {
    const taskIds = []
    for (const m of state.milestones) {
      for (const t of m.subtasks) {
        if (!t.done) taskIds.push(t.id)
      }
    }
    state.review_sessions = buildReviewSessions(profile.reviewConfig, taskIds)
  } else {
    state.review_sessions = state.review_sessions || []
  }

  if (!state.qa) state.qa = { groups: [] }
}
