import type { TodayPayload, FocusTask, AgentQueueItem, RetainerBurnSnippet, InvoiceQueueItem } from '@owsso/studio-types'
import { AlertTriangle, Bot, Flame, Mail, FilePen } from 'lucide-react'
import { useStore } from '../../store'

function formatDue(due: string | null): string {
  if (!due) return 'No due date'
  const d = new Date(due)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const dueDay = new Date(d)
  dueDay.setHours(0, 0, 0, 0)
  const diff = Math.round((dueDay.getTime() - today.getTime()) / 86400000)
  if (diff === 0) return 'Due today'
  if (diff === 1) return 'Due tomorrow'
  if (diff < 0) return `${Math.abs(diff)}d overdue`
  return `Due in ${diff}d`
}

function QueueBadge({ count }: { count: number }) {
  const label = count > 9 ? '9+' : String(count)
  return (
    <span className="inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-accent/20 px-1.5 py-0.5 text-caption font-semibold text-accent">
      {label}
    </span>
  )
}

function FocusList({ tasks }: { tasks: FocusTask[] }) {
  if (tasks.length === 0) {
    return <p className="text-body-sm text-muted">No focus tasks — pin or set due dates on active project tasks.</p>
  }
  return (
    <ul className="space-y-2">
      {tasks.map((t) => (
        <li
          key={`${t.project_id}:${t.task_id}`}
          className="rounded-lg border border-border bg-surface/30 px-3 py-2.5"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-body-sm font-medium text-primary-text">{t.label}</p>
              <p className="mt-0.5 truncate text-caption text-muted">
                {t.client_name ? `${t.client_name} · ` : ''}
                {t.project_name}
              </p>
            </div>
            <div className="flex flex-shrink-0 flex-col items-end gap-1">
              {t.pinned ? (
                <span className="rounded bg-accent/15 px-1.5 py-0.5 text-caption text-accent">Pinned</span>
              ) : null}
              <span className="text-caption text-muted">{formatDue(t.due_date)}</span>
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}

function AgentQueueList({ items }: { items: AgentQueueItem[] }) {
  if (items.length === 0) {
    return <p className="text-body-sm text-muted">No blocked or waiting agents.</p>
  }
  return (
    <ul className="max-h-40 space-y-1.5 overflow-auto" tabIndex={0}>
      {items.map((a) => (
        <li key={`${a.project_id}:${a.task_id}`} className="flex items-center gap-2 text-body-sm">
          <Bot size={14} className={a.queue_reason === 'blocked' ? 'text-red-400' : 'text-amber-400'} />
          <span className="min-w-0 flex-1 truncate text-primary-text">{a.label}</span>
          <span className="flex-shrink-0 text-caption text-muted">{a.project_name}</span>
        </li>
      ))}
    </ul>
  )
}

function BurnList({ items }: { items: RetainerBurnSnippet[] }) {
  if (items.length === 0) {
    return <p className="text-body-sm text-muted">No active retainers.</p>
  }
  return (
    <ul className="space-y-2">
      {items.map((r) => (
        <li key={r.retainer_id}>
          <div className="flex items-center justify-between gap-2 text-caption text-muted">
            <span className="truncate text-primary-text">{r.client_name}</span>
            <span className="flex items-center gap-1.5">
              {r.warn_80 ? (
                <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-amber-200">80%+</span>
              ) : null}
              {r.exhaust_label ? `→ ${r.exhaust_label}` : r.name}
            </span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-border">
            <div
              className={`h-full rounded-full transition-all ${r.warn_80 ? 'bg-amber-400' : 'bg-accent'}`}
              style={{ width: `${r.burn_percent}%` }}
            />
          </div>
          <p className="mt-0.5 text-caption text-muted">
            {r.hours_used != null && r.hours_cap != null
              ? `${r.hours_used}h / ${r.hours_cap}h · `
              : ''}
            {r.burn_percent}% burn · {r.elapsed_percent}% elapsed
          </p>
        </li>
      ))}
    </ul>
  )
}

function InvoiceMiniList({
  items,
  action,
  onAction,
}: {
  items: InvoiceQueueItem[]
  action: 'send' | 'review'
  onAction: (invoiceId: string) => void
}) {
  if (items.length === 0) {
    return <p className="text-body-sm text-muted">Queue empty.</p>
  }
  return (
    <ul className="space-y-1.5">
      {items.slice(0, 5).map((inv) => (
        <li key={inv.id} className="flex items-center justify-between gap-2 text-body-sm">
          <span className="truncate text-primary-text">{inv.number}</span>
          <span className="flex flex-shrink-0 items-center gap-2">
            <span className="text-caption text-muted">
              {inv.currency} {inv.total.toLocaleString()}
            </span>
            <button
              type="button"
              onClick={() => onAction(inv.id)}
              className={
                action === 'send'
                  ? 'rounded bg-accent/15 px-2 py-0.5 text-caption font-medium text-accent hover:bg-accent/25'
                  : 'rounded border border-border px-2 py-0.5 text-caption text-muted hover:text-primary-text'
              }
            >
              {action === 'send' ? 'Send' : 'Review'}
            </button>
          </span>
        </li>
      ))}
    </ul>
  )
}

interface TodayCockpitProps {
  payload: TodayPayload | null
  loading: boolean
  killSwitchActive: boolean
  onSendInvoice: (invoiceId: string) => void
  onReviewInvoice: (invoiceId: string) => void
}

export function TodayCockpit({ payload, loading, killSwitchActive, onSendInvoice, onReviewInvoice }: TodayCockpitProps) {
  if (loading && !payload) {
    return (
      <section aria-labelledby="today-cockpit-heading" className="mb-8 rounded-xl border border-border bg-surface/20 p-5">
        <p className="text-body-sm text-muted">Loading Today cockpit…</p>
      </section>
    )
  }
  if (!payload) return null

  const needsSendCount = payload.needsSend.length
  const draftsCount = payload.draftsToReview.length

  return (
    <section aria-labelledby="today-cockpit-heading" className="mb-8 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="today-cockpit-heading" className="text-label font-semibold uppercase tracking-wide text-accent">
            Today
          </h2>
          <p className="text-caption text-muted">Read-only cockpit · {payload.activeProjectCount} active projects</p>
        </div>
        {killSwitchActive ? (
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1 text-caption font-medium text-red-300">
            <AlertTriangle size={14} />
            Kill-switch active
          </span>
        ) : null}
        {payload.activeProjectWarn ? (
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-caption text-amber-200">
            <AlertTriangle size={14} />
            &gt;15 active projects
          </span>
        ) : null}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-border bg-surface/20 p-4 lg:col-span-1">
          <h3 className="mb-3 text-label font-semibold text-primary-text">Focus (top 3)</h3>
          <FocusList tasks={payload.focusTasks} />
        </div>

        <div className="rounded-xl border border-border bg-surface/20 p-4">
          <h3 className="mb-3 flex items-center gap-2 text-label font-semibold text-primary-text">
            <Bot size={14} className="text-muted" />
            Agent queue
          </h3>
          <AgentQueueList items={payload.agentQueue} />
        </div>

        <div className="rounded-xl border border-border bg-surface/20 p-4">
          <h3 className="mb-3 flex items-center gap-2 text-label font-semibold text-primary-text">
            <Flame size={14} className="text-muted" />
            Retainer burn
          </h3>
          <BurnList items={payload.retainerAlerts} />
        </div>

        <div className="rounded-xl border border-border bg-surface/20 p-4">
          <h3 className="mb-3 flex items-center gap-2 text-label font-semibold text-primary-text">
            <Mail size={14} className="text-muted" />
            Needs send
            {needsSendCount > 0 ? <QueueBadge count={needsSendCount} /> : null}
          </h3>
          <InvoiceMiniList items={payload.needsSend} action="send" onAction={onSendInvoice} />
        </div>

        <div className="rounded-xl border border-border bg-surface/20 p-4 lg:col-span-2">
          <h3 className="mb-3 flex items-center gap-2 text-label font-semibold text-primary-text">
            <FilePen size={14} className="text-muted" />
            Drafts to review
            {draftsCount > 0 ? <QueueBadge count={draftsCount} /> : null}
          </h3>
          <InvoiceMiniList items={payload.draftsToReview} action="review" onAction={onReviewInvoice} />
        </div>
      </div>
    </section>
  )
}

export function TodayCockpitConnected() {
  const todayPayload = useStore((s) => s.todayPayload)
  const todayLoading = useStore((s) => s.todayLoading)
  const agentKillSwitchActive = useStore((s) => s.agentKillSwitchActive)
  const sendInvoiceById = useStore((s) => s.sendInvoiceById)
  const openFinanceInvoice = useStore((s) => s.openFinanceInvoice)

  return (
    <TodayCockpit
      payload={todayPayload}
      loading={todayLoading}
      killSwitchActive={agentKillSwitchActive}
      onSendInvoice={(id) => void sendInvoiceById(id)}
      onReviewInvoice={(id) => void openFinanceInvoice(id)}
    />
  )
}
