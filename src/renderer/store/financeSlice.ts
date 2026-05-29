import type { StateCreator } from 'zustand'
import type { InvoiceStatus, SendChannel } from '@owsso/studio-types'
import type { AppState } from './types'
import type { FinanceSummaryState, StudioInvoice } from '../components/business/finance-types'
import { FINANCE_SPLIT_DEFAULT_RATIO, FINANCE_SPLIT_STORAGE_KEY } from '../components/business/ResizableSplitPanel'

function readSplitRatio(): number {
  try {
    const raw = localStorage.getItem(FINANCE_SPLIT_STORAGE_KEY)
    if (!raw) return FINANCE_SPLIT_DEFAULT_RATIO
    const n = Number(raw)
    return Number.isFinite(n) ? n : FINANCE_SPLIT_DEFAULT_RATIO
  } catch {
    return FINANCE_SPLIT_DEFAULT_RATIO
  }
}

export interface FinanceSliceState {
  studioInvoices: StudioInvoice[]
  selectedInvoiceId: string | null
  selectedInvoice: StudioInvoice | null
  financeSummary: FinanceSummaryState | null
  financeLoading: boolean
  financeSplitRatio: number
  invoiceSendChannel: SendChannel
  invoicePaidCelebration: string | null

  loadFinanceData: () => Promise<void>
  loadFinanceSettings: () => Promise<void>
  selectInvoice: (id: string) => Promise<void>
  createDraftInvoice: (clientId: string) => Promise<boolean>
  approveInvoiceWithPdf: () => Promise<boolean>
  sendSelectedInvoice: (channel?: SendChannel) => Promise<boolean>
  markSelectedInvoicePaid: () => Promise<boolean>
  transitionInvoiceStatus: (to: InvoiceStatus, rejectionReason?: string) => Promise<boolean>
  setFinanceSplitRatio: (ratio: number) => Promise<void>
  setInvoiceSendChannel: (channel: SendChannel) => void
  dismissInvoicePaidCelebration: () => void
  sendInvoiceById: (invoiceId: string, channel?: SendChannel) => Promise<boolean>
  saveFinanceSettings: (patch: Record<string, string>) => Promise<boolean>
  updateFxRate: (rate: number) => Promise<boolean>
}

export const createFinanceSlice: StateCreator<AppState, [], [], FinanceSliceState> = (set, get) => ({
  studioInvoices: [],
  selectedInvoiceId: null,
  selectedInvoice: null,
  financeSummary: null,
  financeLoading: false,
  financeSplitRatio: readSplitRatio(),
  invoiceSendChannel: 'email',
  invoicePaidCelebration: null,

  loadFinanceData: async () => {
    set({ financeLoading: true })
    try {
      const includeDemo = get().showDemoData
      const [listRes, summaryRes] = await Promise.all([
        window.api.studio.listInvoices({ includeDemo }),
        window.api.studio.getFinanceSummary({ includeDemo: false }),
      ])
      if (!listRes.ok) throw new Error(listRes.error)
      if (!summaryRes.ok) throw new Error(summaryRes.error)

      const invoices = (listRes.data ?? []) as StudioInvoice[]
      set({ studioInvoices: invoices, financeSummary: summaryRes.data as FinanceSummaryState })

      const selectedId = get().selectedInvoiceId
      if (selectedId) {
        const still = invoices.find((i) => i.id === selectedId)
        if (still) set({ selectedInvoice: still })
        else set({ selectedInvoiceId: null, selectedInvoice: null })
      }
    } catch (err) {
      get().showToast(err instanceof Error ? err.message : String(err), 'error')
    } finally {
      set({ financeLoading: false })
    }
  },

  loadFinanceSettings: async () => {
    const res = await window.api.studio.getFinanceSummary({ includeDemo: false })
    if (!res.ok) {
      get().showToast(res.error, 'error')
      return
    }
    set({ financeSummary: res.data as FinanceSummaryState })
  },

  selectInvoice: async (id) => {
    set({ selectedInvoiceId: id, financeLoading: true })
    try {
      const [invRes, channelRes] = await Promise.all([
        window.api.studio.getInvoice(id),
        window.api.studio.getInvoice(id).then(async (r) => {
          if (!r.ok || !r.data) return null
          const ch = await window.api.studio.getSendChannel(r.data.client_id)
          return ch.ok ? ch.data?.channel : null
        }),
      ])
      if (!invRes.ok) throw new Error(invRes.error)
      set({
        selectedInvoice: invRes.data as StudioInvoice,
        invoiceSendChannel: channelRes ?? get().invoiceSendChannel,
      })
    } catch (err) {
      get().showToast(err instanceof Error ? err.message : String(err), 'error')
    } finally {
      set({ financeLoading: false })
    }
  },

  createDraftInvoice: async (clientId) => {
    const client = get().studioClients.find((c) => c.id === clientId)
    const res = await window.api.studio.createInvoice({
      client_id: clientId,
      currency: (client?.currency as 'USD' | 'EGP') ?? 'USD',
      created_by: 'human',
      lines: [{ description: 'Professional services', quantity: 1, unit_price: 1000 }],
      notes: null,
    })
    if (!res.ok) {
      get().showToast(res.error, 'error')
      return false
    }
    get().showToast('Draft invoice created.', 'success')
    await get().loadFinanceData()
    if (res.data) await get().selectInvoice(res.data.id)
    return true
  },

  approveInvoiceWithPdf: async () => {
    const inv = get().selectedInvoice
    if (!inv) return false
    const res = await window.api.studio.approveInvoiceWithPdf({
      id: inv.id,
      expected_updated_at: inv.updated_at,
    })
    if (!res.ok) {
      get().showToast(res.error, 'error')
      return false
    }
    get().showToast(`Approved ${res.data?.invoice.number} — PDF saved.`, 'success')
    await get().loadFinanceData()
    if (res.data?.invoice) set({ selectedInvoice: res.data.invoice as StudioInvoice })
    return true
  },

  sendSelectedInvoice: async (channel) => {
    const inv = get().selectedInvoice
    if (!inv) return false
    return get().sendInvoiceById(inv.id, channel ?? get().invoiceSendChannel)
  },

  sendInvoiceById: async (invoiceId, channel) => {
    const inv =
      get().selectedInvoice?.id === invoiceId
        ? get().selectedInvoice
        : ((await window.api.studio.getInvoice(invoiceId)).data as StudioInvoice | undefined)
    if (!inv) {
      get().showToast('Invoice not found.', 'error')
      return false
    }
    const res = await window.api.studio.sendInvoice({
      invoiceId: inv.id,
      expected_updated_at: inv.updated_at,
      channel: channel ?? get().invoiceSendChannel,
    })
    if (!res.ok) {
      get().showToast(res.error, 'error')
      return false
    }
    if (res.data?.channel) set({ invoiceSendChannel: res.data.channel })
    get().showToast(`Invoice sent via ${res.data?.channel ?? 'channel'}.`, 'success')
    await get().loadFinanceData()
    await get().loadTodayPayload()
    if (res.data?.invoice) set({ selectedInvoice: res.data.invoice as StudioInvoice, selectedInvoiceId: inv.id })
    return true
  },

  markSelectedInvoicePaid: async () => {
    const inv = get().selectedInvoice
    if (!inv) return false
    const res = await window.api.studio.markInvoicePaid({
      id: inv.id,
      expected_updated_at: inv.updated_at,
    })
    if (!res.ok) {
      get().showToast(res.error, 'error')
      return false
    }
    if (res.data?.celebrate) set({ invoicePaidCelebration: inv.number })
    get().showToast('Invoice marked paid.', 'success')
    await get().loadFinanceData()
    if (res.data?.invoice) set({ selectedInvoice: res.data.invoice as StudioInvoice })
    return true
  },

  transitionInvoiceStatus: async (to, rejectionReason) => {
    const inv = get().selectedInvoice
    if (!inv) return false
    if (to === 'approved') return get().approveInvoiceWithPdf()
    const res = await window.api.studio.transitionInvoice({
      id: inv.id,
      expected_updated_at: inv.updated_at,
      to,
      rejection_reason: rejectionReason,
    })
    if (!res.ok) {
      get().showToast(res.error, 'error')
      return false
    }
    get().showToast(`Invoice ${to}.`, 'success')
    await get().loadFinanceData()
    if (res.data) set({ selectedInvoice: res.data as StudioInvoice })
    return true
  },

  setFinanceSplitRatio: async (ratio) => {
    set({ financeSplitRatio: ratio })
    try {
      localStorage.setItem(FINANCE_SPLIT_STORAGE_KEY, String(ratio))
    } catch {
      /* ignore */
    }
    await window.api.studio.setSettings({ finance_split_ratio: String(ratio) })
  },

  setInvoiceSendChannel: (channel) => set({ invoiceSendChannel: channel }),
  dismissInvoicePaidCelebration: () => set({ invoicePaidCelebration: null }),

  saveFinanceSettings: async (patch) => {
    const res = await window.api.studio.setSettings(patch)
    if (!res.ok) {
      get().showToast(res.error, 'error')
      return false
    }
    get().showToast('Finance settings saved.', 'success')
    await get().loadFinanceSettings()
    return true
  },

  updateFxRate: async (rate) => {
    const res = await window.api.studio.updateFxRate({ rate })
    if (!res.ok) {
      get().showToast(res.error, 'error')
      return false
    }
    get().showToast('FX rate updated.', 'success')
    await get().loadFinanceSettings()
    return true
  },
})
