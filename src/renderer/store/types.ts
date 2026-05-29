import type {
  TrackerState,
  Lead,
  GtmEvent,
  ContentItem,
  OutreachBatch,
  ProgrammaticPage,
} from '../../main/parser'
import type { WorkspaceStatus } from '../../main/workspace'
import type { AppearanceOverrides, AppearanceScope } from '../appearance/defaults'

export type TabId =
  | 'home'
  | 'business'
  | 'swim-lane'
  | 'task-board'
  | 'agent-hub'
  | 'calendar'
  | 'settings'

export type ProjectId = string
export type Theme = 'dark' | 'light'

export interface Toast {
  id: string
  message: string
  type: 'success' | 'error' | 'info'
}

export const DEFAULT_TAB: TabId = 'home'
export const OWSSO_TABS: TabId[] = [
  'home',
  'business',
  'swim-lane',
  'task-board',
  'agent-hub',
  'calendar',
  'settings',
]

export const PROJECT_TABS: TabId[] = ['swim-lane', 'task-board', 'agent-hub', 'calendar']

export function isProjectTab(tab: TabId): boolean {
  return PROJECT_TABS.includes(tab)
}

export function normalizeActiveTab(tab: string | null | undefined): TabId {
  if (tab && OWSSO_TABS.includes(tab as TabId)) return tab as TabId
  return DEFAULT_TAB
}

export interface AppState {
  // Core data
  tracker: TrackerState | null
  workspaceStatus: WorkspaceStatus | null
  loading: boolean
  error: string | null
  synced: boolean
  toasts: Toast[]


  // UI state
  activeTab: TabId
  activeProjectId: ProjectId
  selectedMilestoneId: string | null
  theme: Theme
  appearanceOverrides: AppearanceOverrides
  appearancePanelOpen: boolean
  projectOverlayOpen: boolean
  taskDetailOverlayOpen: boolean

  // Actions
  setTracker: (data: TrackerState | null) => void
  setWorkspaceStatus: (status: WorkspaceStatus | null) => void
  setActiveTab: (tab: TabId) => void
  setActiveProject: (projectId: ProjectId) => void
  setSelectedMilestoneId: (id: string | null) => void
  setLoading: (v: boolean) => void
  setError: (err: string | null) => void
  setSynced: (v: boolean) => void
  showToast: (message: string, type?: Toast['type']) => void
  dismissToast: (id: string) => void
  toggleTheme: () => void
  setAppearanceToken: (scope: AppearanceScope, key: string, value: string) => void
  resetAppearanceToken: (scope: AppearanceScope, key: string) => void
  resetAppearanceGroup: (group: string) => void
  resetAppearanceAll: () => void
  importAppearance: (json: AppearanceOverrides) => void
  exportAppearance: () => AppearanceOverrides
  setAppearancePanelOpen: (open: boolean) => void
  setProjectOverlayOpen: (open: boolean) => void
  setTaskDetailOverlayOpen: (open: boolean) => void

  // Studio cockpit (Phase A+)
  studioStatus: import('../studio/types').StudioStatus | null
  studioClients: import('../studio/types').StudioClient[]
  studioProjects: import('../studio/types').StudioProject[]
  studioLoading: boolean
  demoFilter: import('../studio/types').DemoFilter
  showDemoData: boolean
  selectedClientId: string | null
  clientSlideOverOpen: boolean
  loadStudioData: () => Promise<void>
  setDemoFilter: (filter: import('../studio/types').DemoFilter) => void
  setShowDemoData: (show: boolean) => Promise<void>
  openClientSlideOver: (clientId: string) => void
  closeClientSlideOver: () => void

  // Business (Phase B)
  businessSubView: import('../studio/types').BusinessSubView
  settingsTab: import('../studio/types').SettingsTabId
  lifecycleFilter: string | null
  selectedBusinessClientId: string | null
  timelineMonth: string | null
  timelineTypeFilter: import('../studio/types').TimelineEventType
  clientTimeline: import('../studio/types').TimelineEvent[]
  timelineMonths: string[]
  studioRetainers: import('../studio/types').StudioRetainer[]
  businessDetailLoading: boolean
  clientModalOpen: boolean
  clientModalMode: 'create' | 'edit'
  projectModalOpen: boolean
  projectModalClientId: string | null
  setBusinessSubView: (view: import('../studio/types').BusinessSubView) => Promise<void>
  setSettingsTab: (tab: import('../studio/types').SettingsTabId) => Promise<void>
  setLifecycleFilter: (stage: string | null) => void
  selectBusinessClient: (clientId: string | null) => Promise<void>
  setTimelineMonth: (month: string | null) => void
  setTimelineTypeFilter: (type: import('../studio/types').TimelineEventType) => void
  loadClientDetail: (clientId: string) => Promise<void>
  openClientModal: (mode: 'create' | 'edit') => void
  closeClientModal: () => void
  openProjectModal: (clientId: string) => void
  closeProjectModal: () => void
  createClient: (payload: Partial<import('../studio/types').StudioClient>) => Promise<boolean>
  updateClient: (
    id: string,
    expectedUpdatedAt: string,
    patch: Partial<import('../studio/types').StudioClient>
  ) => Promise<boolean>
  deleteClient: (id: string) => Promise<boolean>
  createProject: (
    payload: Partial<import('../studio/types').StudioProject> & { name: string; client_id?: string | null }
  ) => Promise<boolean>
  updateProject: (
    id: string,
    expectedUpdatedAt: string,
    patch: Partial<import('../studio/types').StudioProject>
  ) => Promise<boolean>
  refreshProjectFolder: (projectId: string) => Promise<void>
  focusProjectFolder: (project: import('../studio/types').StudioProject) => Promise<void>
  purgeDemoData: () => Promise<boolean>
  loadRetainers: () => Promise<void>

  // Today cockpit (Phase C)
  todayPayload: import('@owsso/studio-types').TodayPayload | null
  todayLoading: boolean
  searchOpen: boolean
  searchQuery: string
  searchResults: import('@owsso/studio-types').SearchResult[]
  searchLoading: boolean
  helpOpen: boolean
  agentKillSwitchActive: boolean
  projectContext: import('./store/todaySlice').ProjectContextBar | null
  loadTodayPayload: () => Promise<void>
  setSearchOpen: (open: boolean) => void
  setSearchQuery: (q: string) => void
  runSearch: (q: string) => Promise<void>
  setHelpOpen: (open: boolean) => void
  engageKillSwitch: (active?: boolean) => Promise<void>
  loadProjectContext: (projectId: string | null) => Promise<void>
  navigateToFinance: () => Promise<void>
  openFinanceInvoice: (invoiceId: string) => Promise<void>

  // Time tracking (Phase D)
  activeTimer: import('./store/timeSlice').ActiveTimerState | null
  timerTick: number
  retainerBurnRows: import('@owsso/studio-types').RetainerBurnSnippet[]
  retainerCelebration: { title: string; retainerId: string } | null
  loadActiveTimer: () => Promise<void>
  startTaskTimer: (projectId: string, taskId: string, billable?: boolean) => Promise<boolean>
  stopTaskTimer: () => Promise<import('@owsso/studio-types').TimeEntry | null>
  tickTimer: () => void
  loadRetainerBurnRows: () => Promise<void>
  dismissRetainerCelebration: () => void
  checkRetainerPeriodCelebrations: () => void

  // Finance (Phase E)
  studioInvoices: import('../components/business/finance-types').StudioInvoice[]
  selectedInvoiceId: string | null
  selectedInvoice: import('../components/business/finance-types').StudioInvoice | null
  financeSummary: import('../components/business/finance-types').FinanceSummaryState | null
  financeLoading: boolean
  financeSplitRatio: number
  invoiceSendChannel: import('@owsso/studio-types').SendChannel
  invoicePaidCelebration: string | null
  loadFinanceData: () => Promise<void>
  loadFinanceSettings: () => Promise<void>
  selectInvoice: (id: string) => Promise<void>
  createDraftInvoice: (clientId: string) => Promise<boolean>
  approveInvoiceWithPdf: () => Promise<boolean>
  sendSelectedInvoice: (channel?: import('@owsso/studio-types').SendChannel) => Promise<boolean>
  sendInvoiceById: (invoiceId: string, channel?: import('@owsso/studio-types').SendChannel) => Promise<boolean>
  markSelectedInvoicePaid: () => Promise<boolean>
  transitionInvoiceStatus: (to: import('@owsso/studio-types').InvoiceStatus, rejectionReason?: string) => Promise<boolean>
  setFinanceSplitRatio: (ratio: number) => Promise<void>
  setInvoiceSendChannel: (channel: import('@owsso/studio-types').SendChannel) => void
  dismissInvoicePaidCelebration: () => void
  saveFinanceSettings: (patch: Record<string, string>) => Promise<boolean>
  updateFxRate: (rate: number) => Promise<boolean>

  // Mutation helpers
  updateTracker: (updater: (draft: TrackerState) => void) => void

  // Decisions
  lockDecision: (taskId: string, answer: string) => void
  unlockDecision: (taskId: string) => void

  // Lead CRUD
  addLead: (lead: Omit<Lead, 'id' | 'created_at' | 'updated_at'>) => void
  updateLead: (id: string, patch: Partial<Lead>) => void
  removeLead: (id: string) => void

  // GTM event CRUD
  addEvent: (event: Omit<GtmEvent, 'id' | 'created_at' | 'updated_at'>) => void
  updateEvent: (id: string, patch: Partial<GtmEvent>) => void
  removeEvent: (id: string) => void

  // Content CRUD
  addContentItem: (item: Omit<ContentItem, 'id' | 'created_at' | 'updated_at'>) => void
  updateContentItem: (id: string, patch: Partial<ContentItem>) => void
  removeContentItem: (id: string) => void

  // Outreach CRUD
  addOutreachBatch: (batch: Omit<OutreachBatch, 'id' | 'created_at' | 'updated_at'>) => void
  updateOutreachBatch: (id: string, patch: Partial<OutreachBatch>) => void
  removeOutreachBatch: (id: string) => void

  // Page CRUD
  addProgrammaticPage: (page: Omit<ProgrammaticPage, 'id' | 'created_at' | 'updated_at'>) => void
  updateProgrammaticPage: (id: string, patch: Partial<ProgrammaticPage>) => void
  removeProgrammaticPage: (id: string) => void
}
