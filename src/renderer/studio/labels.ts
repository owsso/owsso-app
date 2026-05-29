const STATUS_LABELS: Record<string, string> = {
  lead: 'Lead',
  active: 'Active',
  paused: 'Paused',
  done: 'Done',
  today_pinned: 'Today',
}

const LIFECYCLE_LABELS: Record<string, string> = {
  lead: 'Lead',
  qualified: 'Qualified',
  proposal: 'Proposal',
  active: 'Active',
  nurture: 'Nurture',
  churned: 'Churned',
  archived: 'Archived',
}

export function projectStatusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status
}

export function lifecycleLabel(stage: string): string {
  return LIFECYCLE_LABELS[stage] ?? stage
}

export function projectStatusClass(status: string): string {
  switch (status) {
    case 'active':
      return 'bg-accent/15 text-accent'
    case 'paused':
      return 'bg-warning/15 text-warning'
    case 'done':
      return 'bg-muted/20 text-muted'
    case 'lead':
      return 'bg-surface text-primary-text/70'
    default:
      return 'bg-surface text-muted'
  }
}
