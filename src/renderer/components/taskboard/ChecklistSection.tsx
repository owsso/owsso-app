import { OPERATOR_NAME } from '../../operator'
import { useStore } from '../../store'
import type { ChecklistCategory, ChecklistItem } from '../../../main/parser'
import { useState } from 'react'

interface ChecklistSectionProps {
  milestoneId: string
}

export function ChecklistSection({ milestoneId }: ChecklistSectionProps) {
  const tracker = useStore((s) => s.tracker)
  const updateTracker = useStore((s) => s.updateTracker)
  const [collapsed, setCollapsed] = useState(true)

  if (!tracker) return null

  const linkedCategories = tracker.submission_checklist.categories.filter(
    (cat) => cat.items.some((item) => item.linked_milestone === milestoneId)
  )

  if (linkedCategories.length === 0) return null

  const linkedItems: { category: ChecklistCategory; item: ChecklistItem }[] = []
  for (const cat of linkedCategories) {
    for (const item of cat.items) {
      if (item.linked_milestone === milestoneId) {
        linkedItems.push({ category: cat, item })
      }
    }
  }

  const doneCount = linkedItems.filter((li) => li.item.done).length
  const pct = linkedItems.length > 0 ? (doneCount / linkedItems.length) * 100 : 0

  function toggleItem(categoryId: string, itemId: string) {
    updateTracker((draft) => {
      const cat = draft.submission_checklist.categories.find((c) => c.id === categoryId)
      if (!cat) return
      const item = cat.items.find((i) => i.id === itemId)
      if (!item) return
      item.done = !item.done
      if (item.done) {
        item.completed_at = new Date().toISOString()
        item.completed_by = OPERATOR_NAME
      } else {
        item.completed_at = null
        item.completed_by = null
      }
    })
  }

  return (
    <div className="task-checklist-bar">
      <button
        type="button"
        onClick={() => setCollapsed(!collapsed)}
        className="task-checklist-trigger"
      >
        <span
          className={`text-[9px] text-muted transition-transform duration-150 ${collapsed ? '' : 'rotate-90'}`}
          aria-hidden
        >
          ▶
        </span>
        <span className="task-checklist-title">Submission checklist for this milestone</span>
        <span className="text-[10px] font-mono text-muted ml-auto font-semibold">
          {doneCount}/{linkedItems.length}
        </span>
        <div className="w-20 h-1 rounded-full overflow-hidden" style={{ background: 'var(--theme-progress-track)' }}>
          <div
            className="h-full rounded-full bg-accent transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </button>

      {!collapsed && (
        <div className="px-3 py-2 space-y-0.5 border-t border-border/40">
          {linkedItems.map(({ category, item }) => (
            <label
              key={item.id}
              className="flex items-start gap-3 py-1.5 px-2 rounded-md hover:bg-surface/50 cursor-pointer transition-colors"
            >
              <input
                type="checkbox"
                checked={item.done}
                onChange={() => toggleItem(category.id, item.id)}
                className="mt-0.5 w-3.5 h-3.5 rounded border-border accent-accent flex-shrink-0"
              />
              <div className="flex-1 min-w-0">
                <span className={`text-xs leading-snug ${item.done ? 'text-muted line-through' : 'text-primary-text'}`}>
                  {item.label}
                </span>
                <span className="text-[9px] text-muted/60 ml-2">{category.title}</span>
              </div>
              {category.risk_level === 'critical' && (
                <span className="text-[9px] text-behind flex-shrink-0 font-semibold">Critical</span>
              )}
            </label>
          ))}
        </div>
      )}
    </div>
  )
}
