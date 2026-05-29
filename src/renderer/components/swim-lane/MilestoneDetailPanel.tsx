import { useStore } from '../../store'
import { MilestoneView } from './detail-views/MilestoneView'
import { ReviewSessionView } from './detail-views/ReviewSessionView'
import { QAGroupView } from './detail-views/QAGroupView'
import { QAHubView } from './detail-views/QAHubView'
import { CategoryView } from './detail-views/CategoryView'

export type PanelTarget =
  | { type: 'milestone'; id: string }
  | { type: 'category'; id: string }
  | { type: 'qa_hub'; id: string }
  | { type: 'review_session'; id: string }
  | { type: 'qa_group'; id: string }

interface PanelProps {
  target: PanelTarget
  onClose: () => void
}

export function MilestoneDetailPanel({ target, onClose }: PanelProps) {
  const tracker = useStore((s) => s.tracker)

  if (!tracker) return null

  if (target.type === 'milestone') {
    const milestone = tracker.milestones.find((m) => m.id === target.id)
    if (!milestone) return null
    return <MilestoneView milestone={milestone} onClose={onClose} />
  }

  if (target.type === 'review_session') {
    const session = (tracker.review_sessions ?? []).find((s) => s.id === target.id)
    if (!session) return null
    return <ReviewSessionView session={session} onClose={onClose} />
  }

  if (target.type === 'qa_group') {
    const group = (tracker.qa?.groups ?? []).find((g) => g.id === target.id)
    if (!group) return null
    return <QAGroupView group={group} onClose={onClose} />
  }

  if (target.type === 'qa_hub') {
    return <QAHubView onClose={onClose} />
  }

  const category = tracker.submission_checklist.categories.find((c) => c.id === target.id)
  if (!category) return null
  return <CategoryView category={category} onClose={onClose} />
}
