export const OPERATOR_ID = 'owsso' as const
export const OPERATOR_NAME = 'owsso' as const

export function isOperatorAssignee(assignee: string | null | undefined): boolean {
  if (!assignee) return false
  const normalized = assignee.trim().toLowerCase()
  return normalized === OPERATOR_NAME || normalized === 'luqman'
}
