import { useRef } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import type { StudioProject } from '../../studio/types'
import { useContainerWidth } from '../../hooks/useContainerWidth'
import { ProjectCard } from './ProjectCard'

interface VirtualizedProjectGridProps {
  projects: StudioProject[]
  clientNames: Record<string, string>
  onOpenProject: (project: StudioProject) => void
  onClientClick: (clientId: string) => void
}

const CARD_HEIGHT = 220
const GAP = 16
const MIN_COL_WIDTH = 280

function columnCount(width: number): number {
  if (width <= 0) return 1
  return Math.max(1, Math.floor((width + GAP) / (MIN_COL_WIDTH + GAP)))
}

export function VirtualizedProjectGrid({
  projects,
  clientNames,
  onOpenProject,
  onClientClick,
}: VirtualizedProjectGridProps) {
  const { ref: parentRef, width } = useContainerWidth<HTMLDivElement>()
  const cols = columnCount(width)
  const rowCount = Math.ceil(projects.length / cols)

  const rowVirtualizer = useVirtualizer({
    count: rowCount,
    getScrollElement: () => parentRef.current,
    estimateSize: () => CARD_HEIGHT + GAP,
    overscan: 2,
  })

  return (
    <div ref={parentRef} className="h-full overflow-auto px-1" role="list" aria-label="Projects">
      <div
        style={{
          height: `${rowVirtualizer.getTotalSize()}px`,
          width: '100%',
          position: 'relative',
        }}
      >
        {rowVirtualizer.getVirtualItems().map((virtualRow) => {
          const rowIndex = virtualRow.index
          const rowProjects = projects.slice(rowIndex * cols, rowIndex * cols + cols)
          return (
            <div
              key={`${virtualRow.key}-${cols}`}
              className="absolute left-0 top-0 grid w-full gap-4 px-1"
              style={{
                height: `${virtualRow.size}px`,
                transform: `translateY(${virtualRow.start}px)`,
                gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
              }}
            >
              {rowProjects.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  clientName={project.client_id ? clientNames[project.client_id] : null}
                  onOpen={onOpenProject}
                  onClientClick={onClientClick}
                />
              ))}
            </div>
          )
        })}
      </div>
    </div>
  )
}
