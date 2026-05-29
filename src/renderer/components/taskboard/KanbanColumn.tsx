import { memo } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Plus } from 'lucide-react'
import { TaskCard } from './TaskCard'
import { KANBAN_COLUMN_COLORS } from '../../palette'
import type { Subtask } from '../../../main/parser'

export type ColumnId = 'todo' | 'in_progress' | 'review' | 'done' | 'blocked'

interface ColumnConfig {
  id: ColumnId
  label: string
  color: string
}

export const COLUMNS: ColumnConfig[] = [
  { id: 'todo', label: 'To do', color: KANBAN_COLUMN_COLORS.todo },
  { id: 'in_progress', label: 'In progress', color: KANBAN_COLUMN_COLORS.in_progress },
  { id: 'review', label: 'Review', color: KANBAN_COLUMN_COLORS.review },
  { id: 'done', label: 'Done', color: KANBAN_COLUMN_COLORS.done },
  { id: 'blocked', label: 'Blocked', color: KANBAN_COLUMN_COLORS.blocked },
]

interface KanbanColumnProps {
  column: ColumnConfig
  subtasks: Subtask[]
  domain: string
  onCardClick: (subtask: Subtask) => void
}

export const KanbanColumn = memo(function KanbanColumn({ column, subtasks, domain, onCardClick }: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id })
  const ids = subtasks.map((s) => s.id)

  return (
    <div className="kanban-column-shell h-full">
      <div className="kanban-column-header">
        <div className="kanban-column-dot" style={{ backgroundColor: column.color }} />
        <span className="kanban-column-label" style={{ color: column.color }}>
          {column.label}
        </span>
        <span className="kanban-column-count">{subtasks.length}</span>
      </div>

      <div
        ref={setNodeRef}
        aria-label={`${column.label} column — drop tasks here`}
        className={`kanban-column-body ${isOver ? 'kanban-column-body--over' : ''}`}
      >
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          {subtasks.map((s) => (
            <div key={s.id} className="kanban-card-enter">
              <TaskCard subtask={s} domain={domain} onClick={() => onCardClick(s)} />
            </div>
          ))}
        </SortableContext>

        {subtasks.length === 0 && (
          <div className={`kanban-empty-state ${isOver ? 'kanban-empty-state--over' : ''}`}>
            <Plus size={15} strokeWidth={1.75} aria-hidden />
            <span className="text-caption mt-1 tracking-wide">Drop tasks here</span>
          </div>
        )}
      </div>
    </div>
  )
})
