import { useEffect, useLayoutEffect, useCallback, useMemo, useRef, useState } from 'react'
import type { ChecklistCategory, TrackerState } from '../../main/parser'
import { useStore, selectCategoryProgress, selectMilestoneProgress } from '../store'
import { MilestoneDetailPanel, type PanelTarget } from '../components/swim-lane/MilestoneDetailPanel'
import { getMilestoneAccentColor, type DomainLane } from '../domainModel'
import { getQAHubSnapshot } from '../qaHubModel'
import {
  buildWeekColumns,
  formatNowDateLabel,
  getMajorMilestones,
  getMilestoneDisplayWeek,
  getNowWeekFraction,
  getScheduleTotalWeeks,
  getSwimLanes,
  getTrackerSchedulePhases,
  resolveQaHubPlacement,
  resolveSwimLaneId,
  type WeekColumn,
} from '../swimLaneSchedule'
import {
  auditRingColor,
  getColor,
  getProgressCriticalColor,
  getProgressDefaultColor,
  hexWithAlpha,
  swimLaneLabelColor,
  swimLaneRowBackground,
} from '../appearance/colors'
import { getTypographySizePx } from '../appearance/apply'
import { useAppearanceColors } from '../appearance/useAppearanceColors'

const BASE_WEEK_W = 120
const MIN_ZOOM = 1
const MAX_ZOOM = 7
const LANE_H = 112
const LABEL_W = 76
const MILESTONE_STRIP_H = 36
const WEEK_HEADER_H = 56
const HEADER_H = MILESTONE_STRIP_H + WEEK_HEADER_H
const CHECKLIST_H = 210
const NODE_R = 18
const KEY_NODE_R = 22
const PANEL_W = 480

type SwimNodeKind = 'milestone' | 'qa_hub'

interface SwimLaneNode {
  id: string
  kind: SwimNodeKind
  title: string
  laneId: string
  week: number
  color: string
  isKey?: boolean
  metricText: string
  caption?: string
  tooltipMeta?: string[]
  progressPct: number
  target: PanelTarget
  // Milestone-audit verdict (optional): when a milestone-auditor has run, this
  // drives an outer colored ring on the node so the operator can see at a glance
  // which milestones have been audited + the verdict without opening the panel.
  auditVerdict?: 'pass' | 'pass_with_notes' | 'fail'
}


function weekX(week: number, weekW: number): number {
  return (week - 1) * weekW + weekW / 2
}

function timelineX(fractionalWeek: number, weekW: number): number {
  return (fractionalWeek - 1) * weekW
}

function buildSwimLaneNodes(tracker: TrackerState, totalWeeks: number): SwimLaneNode[] {
  const milestoneNodes: SwimLaneNode[] = tracker.milestones
    .filter((milestone) => milestone.id !== 'debug_review')
    .map((milestone) => {
      const progress = selectMilestoneProgress(milestone)
      // `milestone.audit` is set by mcp submit_milestone_audit when a milestone-
      // audit cycle completes. Surfacing it as a colored outer ring lets the
      // operator see audit state at a glance without opening the detail panel.
      const auditVerdict = milestone.audit?.verdict
      const auditTooltip = auditVerdict
        ? `Milestone audit: ${auditVerdict.toUpperCase().replace(/_/g, ' ')}`
        : null
      return {
        id: `milestone:${milestone.id}`,
        kind: 'milestone' as const,
        title: milestone.title,
        laneId: resolveSwimLaneId(milestone, tracker),
        week: getMilestoneDisplayWeek(milestone, tracker, totalWeeks),
        color: getMilestoneAccentColor(milestone),
        isKey: milestone.is_key_milestone,
        metricText: `${progress.done}/${progress.total}`,
        tooltipMeta: [
          `${progress.done}/${progress.total} subtasks complete`,
          milestone.drift_days !== 0
            ? `${Math.abs(milestone.drift_days)} day${Math.abs(milestone.drift_days) !== 1 ? 's' : ''} ${milestone.drift_days > 0 ? 'behind' : 'ahead'}`
            : 'On schedule',
          ...(auditTooltip ? [auditTooltip] : []),
        ],
        progressPct: progress.pct,
        target: { type: 'milestone' as const, id: milestone.id },
        auditVerdict,
      }
    })

  // QA Hub is a synthesized node (not a tracker milestone). Anchor it to the
  // Quality phase (W10) in the Ship & Operate lane so it renders alongside M9
  // without colliding with any real milestone's W10 slot.
  const qaHub = getQAHubSnapshot(tracker)
  const qaPlacement = resolveQaHubPlacement(tracker, totalWeeks)
  const qaNode: SwimLaneNode = {
    id: 'qa-hub',
    kind: 'qa_hub',
    title: 'QA',
    laneId: qaPlacement.laneId,
    week: qaPlacement.week,
    color: qaHub.color,
    metricText: qaHub.metricText,
    caption: qaHub.caption,
    tooltipMeta: qaHub.tooltipMeta,
    progressPct: qaHub.progressPct,
    target: { type: 'qa_hub', id: 'qa' },
  }

  return [...milestoneNodes, qaNode]
}

function getTargetKey(target: PanelTarget | null): string | null {
  return target ? `${target.type}:${target.id}` : null
}

function weekColor(
  week: number,
  phases: { color: string; start_week: number; end_week: number }[],
): string {
  const phase = phases.find((p) => week >= p.start_week && week <= p.end_week)
  return phase?.color || getProgressDefaultColor()
}

export function SwimLaneView() {
  const tracker = useStore((s) => s.tracker)
  const scrollRef = useRef<HTMLDivElement>(null)
  const [panelTarget, setPanelTarget] = useState<PanelTarget | null>(null)
  const [isDraggingCanvas, setIsDraggingCanvas] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, scrollLeft: 0 })
  const containerRef = useRef<HTMLDivElement>(null)
  const [zoomLevel, setZoomLevel] = useState(MIN_ZOOM)
  const weekW = BASE_WEEK_W * zoomLevel

  const lastMouseXRef = useRef<number>(0)
  const pendingScrollRef = useRef<number | null>(null)
  const initialScrollDone = useRef(false)

  const handleZoom = useCallback((direction: 'in' | 'out', clientX?: number) => {
    setZoomLevel(prev => {
      const next = direction === 'in' ? Math.min(MAX_ZOOM, prev + 1) : Math.max(MIN_ZOOM, prev - 1)
      if (next === prev) return prev

      const oldWeekW = prev * BASE_WEEK_W
      const newWeekW = next * BASE_WEEK_W
      const ratio = newWeekW / oldWeekW

      if (scrollRef.current) {
        const container = scrollRef.current
        const rect = container.getBoundingClientRect()
        let mouseX = clientX !== undefined ? clientX : lastMouseXRef.current
        if (!mouseX || mouseX < rect.left || mouseX > rect.right) {
           mouseX = rect.left + rect.width / 2
        }

        const relativeX = mouseX - rect.left
        const absoluteX = container.scrollLeft + relativeX

        if (absoluteX > LABEL_W) {
          const timelineXPos = absoluteX - LABEL_W
          const newTimelineXPos = timelineXPos * ratio
          const newAbsoluteX = LABEL_W + newTimelineXPos
          pendingScrollRef.current = newAbsoluteX - relativeX
        }
      }
      return next
    })
  }, [])

  useLayoutEffect(() => {
    if (pendingScrollRef.current !== null && scrollRef.current) {
      scrollRef.current.scrollLeft = pendingScrollRef.current
      pendingScrollRef.current = null
    }
  }, [zoomLevel])

  const phases = useMemo(
    () => (tracker ? getTrackerSchedulePhases(tracker) : []),
    [tracker],
  )
  const lanes = useMemo(
    () => (tracker ? getSwimLanes(tracker) : []),
    [tracker],
  )
  const totalWeeks = useMemo(() => getScheduleTotalWeeks(phases), [phases])
  const totalWidth = totalWeeks * weekW
  const majorMilestones = useMemo(
    () => (tracker ? getMajorMilestones(tracker, totalWeeks) : []),
    [tracker, totalWeeks],
  )
  const nodes = useMemo(
    () => (tracker ? buildSwimLaneNodes(tracker, totalWeeks) : []),
    [tracker, totalWeeks],
  )
  const weekColumns = useMemo(
    () => (tracker ? buildWeekColumns(tracker.project.start_date, totalWeeks) : []),
    [tracker, totalWeeks],
  )
  const nowWeekFraction = useMemo(
    () => (tracker ? getNowWeekFraction(tracker, totalWeeks) : 1),
    [tracker, totalWeeks],
  )
  const nowDateLabel = formatNowDateLabel()
  const selectedTargetKey = getTargetKey(panelTarget)

  useEffect(() => {
    if (scrollRef.current && !initialScrollDone.current) {
      const targetX = LABEL_W + timelineX(nowWeekFraction, weekW) - scrollRef.current.clientWidth / 2
      scrollRef.current.scrollLeft = Math.max(0, targetX)
      initialScrollDone.current = true
    }
  }, [nowWeekFraction, weekW])

  useEffect(() => {
    const container = scrollRef.current

    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey) {
        if (e.key === '=' || e.key === '+') {
          e.preventDefault()
          handleZoom('in')
        } else if (e.key === '-' || e.key === '_') {
          e.preventDefault()
          handleZoom('out')
        }
      }
    }

    function handleWheel(e: WheelEvent) {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault()
        if (e.deltaY < 0) {
          handleZoom('in', e.clientX)
        } else if (e.deltaY > 0) {
          handleZoom('out', e.clientX)
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    if (container) {
      container.addEventListener('wheel', handleWheel, { passive: false })
    }
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      if (container) {
        container.removeEventListener('wheel', handleWheel)
      }
    }
  }, [handleZoom])

  function handleMouseDown(e: React.MouseEvent) {
    if (e.button !== 0) return
    const target = e.target as HTMLElement
    if (target.closest('button') || target.closest('a')) return

    setIsDraggingCanvas(true)
    setDragStart({ x: e.clientX, scrollLeft: scrollRef.current?.scrollLeft || 0 })
  }

  function handleMouseMove(e: React.MouseEvent) {
    lastMouseXRef.current = e.clientX
    if (!isDraggingCanvas || !scrollRef.current) return
    e.preventDefault()
    const dx = e.clientX - dragStart.x
    scrollRef.current.scrollLeft = dragStart.scrollLeft - dx
  }

  function handleMouseUp() {
    setIsDraggingCanvas(false)
  }

  if (!tracker) return null

  const dynamicLaneH = LANE_H
  const gridBodyH = lanes.length * dynamicLaneH + CHECKLIST_H
  const totalContentH = HEADER_H + gridBodyH
  const nowLineLeft = LABEL_W + timelineX(nowWeekFraction, weekW)
  const activeWeek = Math.min(totalWeeks, Math.max(1, Math.ceil(nowWeekFraction - 0.001)))

  return (
    <div ref={containerRef} className="swim-lane-view h-full relative overflow-hidden">
      <div
        ref={scrollRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        className={`h-full overflow-auto ${isDraggingCanvas ? 'cursor-grabbing select-none' : 'cursor-grab'}`}
        style={{ scrollbarWidth: 'thin', scrollbarColor: `${getColor('--theme-scrollbar-thumb')} ${getColor('--theme-dark')}` }}
      >
        <div className="relative" style={{ width: LABEL_W + totalWidth, minHeight: totalContentH }}>
          {Array.from({ length: totalWeeks + 1 }).map((_, i) => (
            <div
              key={`grid-${i}`}
              className="swim-lane-grid-line absolute pointer-events-none"
              style={{
                left: LABEL_W + i * weekW,
                top: HEADER_H,
                height: gridBodyH,
              }}
            />
          ))}

          {zoomLevel >= 4 && Array.from({ length: totalWeeks * 7 }).map((_, i) => {
            if (i % 7 === 0) return null
            return (
              <div
                key={`grid-day-${i}`}
                className="absolute pointer-events-none border-l border-black/5 dark:border-white/5 transition-opacity duration-300"
                style={{
                  left: LABEL_W + i * (weekW / 7),
                  top: HEADER_H,
                  height: gridBodyH,
                  opacity: 1,
                }}
              />
            )
          })}

          <div
            className="swim-lane-active-week absolute pointer-events-none"
            style={{
              left: LABEL_W + (activeWeek - 1) * weekW,
              width: weekW,
              top: HEADER_H,
              height: gridBodyH,
            }}
          />

          {/* NOW cursor — vertical timeline position */}
          <div
            className="absolute pointer-events-none z-[25]"
            style={{
              left: nowLineLeft,
              top: 0,
              height: totalContentH,
              width: 0,
            }}
          >
            <div
              className="swim-lane-now-line absolute top-0 bottom-0 left-0 w-px"
            />
            <div className="absolute top-2 -translate-x-1/2 flex flex-col items-center">
              <div className="swim-lane-now-badge">Now</div>
              <div className="swim-lane-now-date">{nowDateLabel}</div>
            </div>
          </div>

          {/* Timeline header: milestone strip + week calendar */}
          <div className="swim-lane-header flex sticky top-0 z-30" style={{ height: HEADER_H }}>
            <div
              className="swim-lane-header-corner flex-shrink-0 flex items-end pb-2 px-2"
              style={{ width: LABEL_W }}
            >
              <span className="swim-lane-header-label">Phases</span>
            </div>
            <div className="relative swim-lane-header-corner" style={{ width: totalWidth }}>
              <div className="relative" style={{ height: MILESTONE_STRIP_H }}>
                {majorMilestones.map((mm) => (
                  <div
                    key={mm.label}
                    className="absolute top-2 flex flex-col items-center"
                    style={{ left: weekX(mm.week, weekW) - 48, width: 96 }}
                  >
                    <svg width="12" height="12" viewBox="0 0 20 20" className="mb-0.5 opacity-90">
                      <rect
                        x="4"
                        y="4"
                        width="12"
                        height="12"
                        rx="2"
                        transform="rotate(45 10 10)"
                        fill={mm.color}
                      />
                    </svg>
                    <span
                      className="swim-lane-phase-marker text-center"
                      style={{ color: mm.color }}
                    >
                      {mm.label}
                    </span>
                  </div>
                ))}
              </div>
              <WeekTimelineHeader
                weeks={weekColumns}
                activeWeek={activeWeek}
                totalWidth={totalWidth}
                weekW={weekW}
                zoomLevel={zoomLevel}
              />
            </div>
          </div>

          {lanes.map((lane) => {
            const laneNodes = nodes
              .filter((node) => node.laneId === lane.id)
              .sort((a, b) => a.week - b.week || a.title.localeCompare(b.title))

            return (
              <SwimLane
                key={lane.id}
                lane={lane}
                nodes={laneNodes}
                totalWidth={totalWidth}
                selectedTargetKey={selectedTargetKey}
                onSelect={(target) => setPanelTarget(target)}
                laneHeight={dynamicLaneH}
                weekW={weekW}
              />
            )
          })}

          <ChecklistLane
            categories={tracker.submission_checklist.categories}
            phases={phases}
            totalWidth={totalWidth}
            totalWeeks={totalWeeks}
            selectedId={panelTarget?.type === 'category' ? panelTarget.id : null}
            onSelect={(id) => setPanelTarget({ type: 'category', id })}
          />
        </div>
      </div>

      <div
        className="absolute top-0 right-0 h-full z-40 transition-transform duration-300 ease-out"
        style={{
          width: PANEL_W,
          transform: panelTarget ? 'translateX(0)' : `translateX(${PANEL_W}px)`,
        }}
      >
        {panelTarget && <MilestoneDetailPanel target={panelTarget} onClose={() => setPanelTarget(null)} />}
      </div>

      {panelTarget && (
        <div className="absolute inset-0 z-30 bg-black/30 transition-opacity" onClick={() => setPanelTarget(null)} />
      )}
    </div>
  )
}

interface SwimLaneProps {
  lane: DomainLane
  nodes: SwimLaneNode[]
  totalWidth: number
  selectedTargetKey: string | null
  onSelect: (target: PanelTarget) => void
  laneHeight: number
  weekW: number
}

function SwimLane({
  lane,
  nodes,
  totalWidth,
  selectedTargetKey,
  onSelect,
  laneHeight,
  weekW,
}: SwimLaneProps) {
  const labelColor = swimLaneLabelColor(lane.color)
  const rowBackground = swimLaneRowBackground(lane.color)

  const weekGroups = new Map<number, number>()
  nodes.forEach((node) => weekGroups.set(node.week, (weekGroups.get(node.week) || 0) + 1))

  const weekIndexes = new Map<number, number>()
  const nodePositions = nodes.map((node) => {
    const idx = weekIndexes.get(node.week) || 0
    weekIndexes.set(node.week, idx + 1)
    const total = weekGroups.get(node.week) || 1
    const baseY = laneHeight / 2 - 8

    if (total === 1) return { node, y: baseY, stacked: false }

    const spacing = total >= 3 ? 60 : 78
    const groupH = (total - 1) * spacing
    const y = baseY - groupH / 2 + idx * spacing
    return { node, y, stacked: true }
  })

  return (
    <div className="flex" style={{ height: laneHeight, position: 'relative' }}>
      <div
        className="swim-lane-row-label-cell flex-shrink-0 sticky left-0 z-20 flex items-center justify-center"
        style={{ width: LABEL_W, borderBottomColor: hexWithAlpha(labelColor, 0.14) }}
      >
        <span
          className="swim-lane-row-label"
          style={{ color: labelColor, writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
        >
          {lane.label}
        </span>
      </div>

      <div
        className="swim-lane-row-body relative"
        style={{
          width: totalWidth,
          backgroundColor: rowBackground,
          borderBottomColor: hexWithAlpha(labelColor, 0.1),
        }}
      >
        {nodePositions.map(({ node, y, stacked }) => (
          <SwimLaneNodeCard
            key={node.id}
            node={node}
            baseY={y}
            isSelected={selectedTargetKey === getTargetKey(node.target)}
            labelSide={stacked ? 'right' : 'bottom'}
            onSelect={() => onSelect(node.target)}
            weekW={weekW}
          />
        ))}
      </div>
    </div>
  )
}

interface SwimLaneNodeCardProps {
  node: SwimLaneNode
  baseY: number
  isSelected: boolean
  labelSide: 'bottom' | 'right'
  onSelect: () => void
  weekW: number
}

function SwimLaneNodeCard({
  node,
  baseY,
  isSelected,
  labelSide,
  onSelect,
  weekW,
}: SwimLaneNodeCardProps) {
  useAppearanceColors()
  const theme = useStore((s) => s.theme)
  const captionSize = getTypographySizePx('--text-caption')
  const tagSize = getTypographySizePx('--text-tag')
  const r = node.isKey ? KEY_NODE_R : NODE_R
  const size = r * 2 + 4
  const ringR = r - 3
  const circumference = 2 * Math.PI * ringR
  const x = weekX(node.week, weekW)
  const nodeFill = theme === 'light' ? '#FFFFFF' : getColor('--theme-panel')
  const nodeStroke = hexWithAlpha(getColor('--theme-primary-text'), theme === 'light' ? 0.12 : 0.08)
  const progressTrack = getColor('--theme-progress-track')
  const metricFill = '#867461'

  return (
    <button
      type="button"
      className="absolute group cursor-pointer"
      style={{
        left: x - size / 2,
        top: baseY - size / 2 - (node.isKey ? 4 : 0),
      }}
      onClick={onSelect}
      aria-label={node.title}
    >
      <div className={labelSide === 'right' ? 'flex flex-row items-center gap-3' : 'flex flex-col items-center'}>
        <div
          className="relative flex-shrink-0"
          style={theme === 'light' ? { filter: 'drop-shadow(0 1px 2px rgba(44, 47, 42, 0.1))' } : undefined}
        >
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            {/* Outer audit-verdict ring — appears only after a milestone audit has run */}
            {node.auditVerdict && (
              <circle
                cx={size / 2}
                cy={size / 2}
                r={r + 1}
                fill="none"
                stroke={auditRingColor(node.auditVerdict)}
                strokeWidth="1.5"
                strokeDasharray={node.auditVerdict === 'fail' ? '3 2' : undefined}
                opacity={0.85}
              />
            )}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={ringR}
              fill={nodeFill}
              stroke={nodeStroke}
              strokeWidth="1.5"
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={ringR}
              fill="none"
              stroke={progressTrack}
              strokeWidth="2.5"
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={ringR}
              fill="none"
              stroke={node.color}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray={`${(node.progressPct / 100) * circumference} ${circumference}`}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
            <text
              x={size / 2}
              y={size / 2}
              textAnchor="middle"
              dominantBaseline="central"
              fill={metricFill}
              fontSize={node.kind === 'milestone' ? (node.isKey ? tagSize : captionSize) : captionSize}
              className="swim-node-metric"
            >
              {node.metricText}
            </text>
          </svg>

          {node.isKey && (
            <div className="absolute inset-0 rounded-full pointer-events-none" style={{ boxShadow: `0 0 16px 3px ${node.color}30` }} />
          )}

          {isSelected && (
            <div className="absolute -inset-1 rounded-full border-2 pointer-events-none" style={{ borderColor: node.color }} />
          )}
        </div>

        <div className={`min-w-0 ${labelSide === 'right' ? 'max-w-[180px] text-left' : 'mt-1.5 max-w-[120px] text-center'}`}>
          <div className="swim-node-label truncate">{node.title}</div>
        </div>

        <div
          className="absolute left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none z-50"
          style={{ top: size + 8 }}
        >
          <div className="swim-node-tooltip text-center whitespace-nowrap">
            <div className="text-tag leading-tight font-semibold text-primary-text">{node.title}</div>
            {(node.tooltipMeta ?? []).map((line) => (
              <div key={`${node.id}-${line}`} className="text-caption mt-1" style={{ color: node.color }}>
                {line}
              </div>
            ))}
          </div>
        </div>
      </div>
    </button>
  )
}

interface WeekTimelineHeaderProps {
  weeks: WeekColumn[]
  activeWeek: number
  totalWidth: number
  weekW: number
  zoomLevel: number
}

function WeekTimelineHeader({ weeks, activeWeek, totalWidth, weekW, zoomLevel }: WeekTimelineHeaderProps) {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

  return (
    <div className="swim-lane-week-col relative" style={{ width: totalWidth, height: WEEK_HEADER_H }}>
      {weeks.map((week) => {
        const isActive = week.week === activeWeek
        return (
          <div
            key={week.week}
            className="absolute inset-y-0 flex flex-col"
            style={{
              left: (week.week - 1) * weekW,
              width: weekW,
            }}
          >
            {zoomLevel >= 4 ? (
              <div className="flex flex-col w-full h-full animate-in fade-in duration-300">
                <div className="flex items-center justify-center text-center px-1 h-[28px] border-b border-black/5 dark:border-white/5">
                  <span className={`text-[10px] font-medium tracking-wide ${isActive ? 'text-blue-500 dark:text-blue-400' : 'text-primary-text/60'}`}>
                    {week.label} <span className="opacity-70 ml-1">({week.dateRange})</span>
                  </span>
                </div>
                <div className="flex w-full h-[28px]">
                  {days.map((d) => (
                    <div key={d} className="flex-1 flex items-center justify-center border-r border-black/5 dark:border-white/5 last:border-r-0">
                      <span className="text-[9px] font-semibold tracking-wider text-primary-text/40 uppercase">{d}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-center px-1 animate-in fade-in duration-300">
                <span className={`text-[11px] font-medium tracking-wide ${isActive ? 'text-blue-500 dark:text-blue-400' : 'text-primary-text/80'}`}>
                  {week.label}
                </span>
                <span className={`text-[10px] mt-0.5 ${isActive ? 'text-blue-500/80 dark:text-blue-400/80' : 'text-primary-text/40'}`}>
                  {week.dateRange}
                </span>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

interface ChecklistLaneProps {
  categories: ChecklistCategory[]
  phases: { color: string; start_week: number; end_week: number }[]
  totalWidth: number
  totalWeeks: number
  selectedId: string | null
  onSelect: (id: string) => void
}

function ChecklistLane({
  categories,
  phases,
  totalWidth,
  totalWeeks,
  selectedId,
  onSelect,
}: ChecklistLaneProps) {
  return (
    <div className="flex" style={{ height: CHECKLIST_H }}>
      <div
        className="swim-lane-row-label-cell flex-shrink-0 sticky left-0 z-20 flex items-center justify-center"
        style={{ width: LABEL_W }}
      >
        <span
          className="swim-checklist-row-label"
          style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
        >
          Checklist
        </span>
      </div>

      <div
        className="swim-lane-row-body relative border-b border-border/40"
        style={{ width: totalWidth, backgroundColor: hexWithAlpha(getColor('--theme-accent'), 0.03) }}
      >
        <div className="swim-checklist-panel absolute inset-0">
          <div className="swim-checklist-title">Submission checklist</div>

          <div className="grid grid-cols-5 gap-2">
            {categories.map((cat) => {
              const { done, total, pct } = selectCategoryProgress(cat)
              const isCritical = cat.risk_level === 'critical'
              const dotColor = weekColor(Math.min(cat.target_week, totalWeeks), phases)

              return (
                <div
                  key={cat.id}
                  role="button"
                  tabIndex={0}
                  className={`swim-checklist-card ${
                    selectedId === cat.id ? 'swim-checklist-card--selected' : ''
                  } ${isCritical ? 'swim-checklist-card--critical' : ''}`}
                  onClick={() => onSelect(cat.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      onSelect(cat.id)
                    }
                  }}
                >
                  <div className="flex items-center gap-1.5 mb-1.5 min-w-0">
                    <span className="swim-checklist-card-title truncate">{cat.title}</span>
                    <span
                      className="w-1.5 h-1.5 rounded-full flex-shrink-0 ml-auto"
                      style={{ backgroundColor: dotColor }}
                    />
                  </div>
                  <div className="w-full h-[3px] rounded-full overflow-hidden" style={{ backgroundColor: 'var(--theme-progress-track)' }}>
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%`, backgroundColor: isCritical ? getProgressCriticalColor() : getProgressDefaultColor() }}
                    />
                  </div>
                  <div className="flex items-center justify-between mt-1">
                    <span className="swim-checklist-card-meta">{done}/{total}</span>
                    {isCritical && (
                      <span className="text-[9px] font-semibold text-behind uppercase tracking-wide">Critical</span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
