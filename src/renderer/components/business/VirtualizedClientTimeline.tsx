import { useRef } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import type { TimelineEvent } from '../../studio/types'
import { useContainerWidth } from '../../hooks/useContainerWidth'

interface VirtualizedClientTimelineProps {
  events: TimelineEvent[]
  months: string[]
  selectedMonth: string | null
  onSelectMonth: (month: string | null) => void
}

const ROW_HEIGHT = 72

export function VirtualizedClientTimeline({
  events,
  months,
  selectedMonth,
  onSelectMonth,
}: VirtualizedClientTimelineProps) {
  const { ref: parentRef, width } = useContainerWidth<HTMLDivElement>()

  const rowVirtualizer = useVirtualizer({
    count: events.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 4,
  })

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      {months.length > 0 && (
        <div className="flex flex-wrap gap-2 border-b border-border pb-3">
          <button
            type="button"
            onClick={() => onSelectMonth(null)}
            className={`rounded-md px-2 py-1 text-caption ${
              selectedMonth === null ? 'bg-accent/15 text-accent' : 'text-muted hover:text-primary-text'
            }`}
          >
            All months
          </button>
          {months.map((month) => (
            <button
              key={month}
              type="button"
              onClick={() => onSelectMonth(month)}
              className={`rounded-md px-2 py-1 text-caption ${
                selectedMonth === month ? 'bg-accent/15 text-accent' : 'text-muted hover:text-primary-text'
              }`}
            >
              {month}
            </button>
          ))}
        </div>
      )}

      <div ref={parentRef} className="min-h-0 flex-1 overflow-auto" role="list" aria-label="Client timeline">
        {events.length === 0 ? (
          <p className="text-body-sm text-muted">No timeline events for this filter.</p>
        ) : (
          <div
            style={{ height: `${rowVirtualizer.getTotalSize()}px`, width: width || '100%', position: 'relative' }}
          >
            {rowVirtualizer.getVirtualItems().map((virtualRow) => {
              const event = events[virtualRow.index]
              return (
                <div
                  key={event.id}
                  role="listitem"
                  className="absolute left-0 top-0 w-full border-b border-border/60 px-1 py-2"
                  style={{ height: `${virtualRow.size}px`, transform: `translateY(${virtualRow.start}px)` }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-body-sm font-medium text-primary-text">{event.title}</p>
                      {event.body && <p className="mt-0.5 truncate text-caption text-muted">{event.body}</p>}
                    </div>
                    <span className="shrink-0 rounded-md bg-surface px-2 py-0.5 text-caption text-muted">
                      {event.event_type}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-caption text-muted">
                    {new Date(event.occurred_at).toLocaleString()}
                  </p>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
