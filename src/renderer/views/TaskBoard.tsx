import { useState, useMemo, useCallback, useEffect, useRef } from 'react'
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { useStore, selectCurrentWeek, selectMilestoneProgress } from '../store'
import { isOperatorAssignee, OPERATOR_NAME } from '../operator'
import type { Subtask } from '../../main/parser'
import { isAgentOwnedTask } from '../projectKind'
import { ContextBar } from '../components/taskboard/ContextBar'
import { FilterBar, type FilterType } from '../components/taskboard/FilterBar'
import { KanbanColumn, COLUMNS, type ColumnId } from '../components/taskboard/KanbanColumn'
import { TaskDetailModal } from '../components/taskboard/TaskDetailModal'
import { ChecklistSection } from '../components/taskboard/ChecklistSection'
import { MilestoneCelebration } from '../components/MilestoneCelebration'
import { getSortedMilestones } from '../store/selectors'
import { assertTaskCompletionAllowed } from '../lib/taskGates'

export function TaskBoard() {
  const tracker = useStore((s) => s.tracker)
  const updateTracker = useStore((s) => s.updateTracker)
  const setActiveTab = useStore((s) => s.setActiveTab)
  const selectedMilestoneId = useStore((s) => s.selectedMilestoneId)
  const setSelectedMilestoneId = useStore((s) => s.setSelectedMilestoneId)

  // Sort milestones for consistent ordering across the component
  const stableSortedMilestones = useMemo(() => getSortedMilestones(tracker), [tracker])

  // Resolve the active index from the persisted milestone ID (or fall back to current week)
  const activeMilestoneIndex = useMemo(() => {
    if (selectedMilestoneId && stableSortedMilestones.length) {
      const idx = stableSortedMilestones.findIndex((m) => m.id === selectedMilestoneId)
      if (idx >= 0) return idx
    }
    // Default: find the current-week milestone
    if (!stableSortedMilestones.length) return 0
    const week = selectCurrentWeek(tracker!)
    const exactIdx = stableSortedMilestones.findIndex((m) => m.week === week)
    if (exactIdx >= 0) return exactIdx
    const afterIdx = stableSortedMilestones.findIndex((m) => m.week >= week)
    return afterIdx >= 0 ? afterIdx : 0
  }, [selectedMilestoneId, stableSortedMilestones, tracker])

  const handleMilestoneChange = useCallback(
    (index: number) => {
      const ms = stableSortedMilestones[index]
      if (ms) setSelectedMilestoneId(ms.id)
    },
    [stableSortedMilestones, setSelectedMilestoneId]
  )
  const [filter, setFilter] = useState<FilterType>('all')
  const [selectedTask, setSelectedTask] = useState<Subtask | null>(null)
  const [dragActiveId, setDragActiveId] = useState<string | null>(null)
  const [celebrationTitle, setCelebrationTitle] = useState<string | null>(null)
  const prevMilestonePct = useRef<Map<string, number>>(new Map())

  const setTaskDetailOverlayOpen = useStore((s) => s.setTaskDetailOverlayOpen)

  useEffect(() => {
    setTaskDetailOverlayOpen(selectedTask !== null)
    return () => setTaskDetailOverlayOpen(false)
  }, [selectedTask, setTaskDetailOverlayOpen])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const milestone = stableSortedMilestones[activeMilestoneIndex]

  const blockedCount = useMemo(() => {
    if (!milestone) return 0
    return milestone.subtasks.filter((s) => s.status === 'blocked').length
  }, [milestone])

  const visibleColumns = useMemo(
    () => COLUMNS.filter((col) => col.id !== 'blocked' || blockedCount > 0),
    [blockedCount],
  )

  useEffect(() => {
    if (!tracker) return
    for (const m of stableSortedMilestones) {
      const { pct } = selectMilestoneProgress(m)
      const prev = prevMilestonePct.current.get(m.id) ?? 0
      if (prev < 100 && pct >= 100) {
        setCelebrationTitle(m.title)
      }
      prevMilestonePct.current.set(m.id, pct)
    }
  }, [stableSortedMilestones, tracker])

  if (!tracker) return null
  if (!milestone) return null

  // Apply filters
  const filteredSubtasks = milestone.subtasks.filter((s) => {
    switch (filter) {
      case 'my_tasks':
        return isOperatorAssignee(s.assignee)
      case 'agent_tasks':
        return isAgentOwnedTask(s)
      case 'blocked':
        return s.status === 'blocked'
      default:
        return true
    }
  })

  // Filter counts (computed from all subtasks, not filtered ones)
  const filterCounts: Record<FilterType, number> = {
    all: milestone.subtasks.length,
    my_tasks: milestone.subtasks.filter((s) => isOperatorAssignee(s.assignee)).length,
    agent_tasks: milestone.subtasks.filter((s) => isAgentOwnedTask(s)).length,
    blocked: milestone.subtasks.filter((s) => s.status === 'blocked').length,
  }

  // Group into columns
  const columnTasks: Record<ColumnId, Subtask[]> = {
    todo: filteredSubtasks.filter((s) => s.status === 'todo'),
    in_progress: filteredSubtasks.filter((s) => s.status === 'in_progress'),
    review: filteredSubtasks.filter((s) => s.status === 'review'),
    done: filteredSubtasks.filter((s) => s.status === 'done'),
    blocked: filteredSubtasks.filter((s) => s.status === 'blocked'),
  }

  // Find which column a task belongs to
  function findColumnOfTask(taskId: string): ColumnId | null {
    for (const [colId, tasks] of Object.entries(columnTasks)) {
      if (tasks.some((t) => t.id === taskId)) return colId as ColumnId
    }
    return null
  }

  function handleDragStart(event: DragStartEvent) {
    setDragActiveId(event.active.id as string)
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    setDragActiveId(null)

    if (!over) return

    const taskId = active.id as string
    const sourceColumn = findColumnOfTask(taskId)

    // Determine target column: either directly a column droppable, or the column of the task we're over
    let targetColumn: ColumnId | null = null
    if (COLUMNS.some((c) => c.id === over.id)) {
      targetColumn = over.id as ColumnId
    } else {
      targetColumn = findColumnOfTask(over.id as string)
    }

    if (!sourceColumn || !targetColumn || sourceColumn === targetColumn) return

    // Re-read the milestone ID from current store state to avoid stale closure
    const freshTracker = useStore.getState().tracker
    if (!freshTracker) return
    const freshMilestone = getSortedMilestones(freshTracker)[activeMilestoneIndex]
    if (!freshMilestone) return

    if (targetColumn === 'done' || targetColumn === 'review') {
      const gateReason = assertTaskCompletionAllowed(
        freshTracker,
        taskId,
        freshMilestone.id,
        targetColumn,
      )
      if (gateReason) {
        useStore.getState().showToast(gateReason, 'error')
        return
      }
    }

    // Update the task status
    updateTracker((draft) => {
      const ms = draft.milestones.find((m) => m.id === freshMilestone.id)
      if (!ms) return
      const task = ms.subtasks.find((s) => s.id === taskId)
      if (!task) return

      task.status = targetColumn!
      task.done = targetColumn === 'done'

      if (targetColumn === 'done') {
        task.completed_at = new Date().toISOString()
        task.completed_by = task.assignee || OPERATOR_NAME
        task.blocked_by = null
        task.blocked_reason = null
      } else if (targetColumn === 'blocked') {
        task.blocked_by = task.blocked_by || 'unknown'
        task.completed_at = null
        task.completed_by = null
      } else {
        task.blocked_by = null
        task.blocked_reason = null
        task.completed_at = null
        task.completed_by = null
      }
    })
  }

  // Find the dragged task for overlay
  const draggedTask = dragActiveId
    ? milestone.subtasks.find((s) => s.id === dragActiveId) ?? null
    : null

  return (
    <div className="task-board h-full flex flex-col">
      <ContextBar
        milestones={stableSortedMilestones}
        activeMilestoneIndex={activeMilestoneIndex}
        onMilestoneChange={handleMilestoneChange}
      />

      <FilterBar active={filter} onChange={setFilter} counts={filterCounts} />

      <div className="task-board-canvas">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div
            className="grid gap-4 h-full min-w-full"
            style={{ gridTemplateColumns: `repeat(${visibleColumns.length}, minmax(220px, 1fr))` }}
          >
            {visibleColumns.map((col) => (
              <KanbanColumn
                key={col.id}
                column={col}
                subtasks={columnTasks[col.id]}
                domain={milestone.domain}
                onCardClick={(s) => setSelectedTask(s)}
              />
            ))}
          </div>

          {/* Drag overlay for visual feedback */}
          <DragOverlay>
            {draggedTask ? (
              <div className="task-card-surface max-w-[240px] opacity-95 cursor-grabbing">
                <p className="text-body text-primary-text font-semibold leading-snug line-clamp-3">{draggedTask.label}</p>
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      </div>

      <ChecklistSection milestoneId={milestone.id} />

      {/* 3.5 — Card detail modal */}
      {selectedTask && (
        <TaskDetailModal
          subtask={selectedTask}
          milestoneId={milestone.id}
          milestoneTitle={milestone.title}
          domain={milestone.domain}
          onClose={() => setSelectedTask(null)}
          onSwitchToSwimLane={() => setActiveTab('swim-lane')}
        />
      )}

      {celebrationTitle && (
        <MilestoneCelebration
          title={celebrationTitle}
          onComplete={() => setCelebrationTitle(null)}
        />
      )}
    </div>
  )
}
