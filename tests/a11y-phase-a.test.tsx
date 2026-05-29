/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render } from '@testing-library/react'
import axe from 'axe-core'
import { HomeView } from '../src/renderer/views/HomeView'
import { SettingsView } from '../src/renderer/views/SettingsView'
import type { StudioClient, StudioProject } from '../src/renderer/studio/types'

const mockClients: StudioClient[] = [
  {
    id: 'c1',
    slug: 'helio',
    name: 'Helio Labs',
    name_ar: null,
    lifecycle_stage: 'active',
    tax_rate: null,
    currency: 'USD',
    is_demo: true,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
]

const mockProjects: StudioProject[] = [
  {
    id: 'p1',
    client_id: 'c1',
    name: 'Helio Rebrand',
    slug: 'helio-rebrand',
    drive_folder: 'helio/rebrand',
    tracker_path: null,
    service_type: 'Brand',
    template_id: null,
    parser_version: null,
    status: 'active',
    is_demo: true,
    is_personal: false,
    folder_missing: false,
    is_sandbox: false,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
]

const mockState = {
  studioStatus: {
    schemaVersion: 1,
    dbPath: 'C:/tmp/studio.db',
    projectsRootValid: true,
    projectsRoot: 'C:/projects',
    demoCount: 1,
  },
  studioClients: mockClients,
  studioProjects: mockProjects,
  studioLoading: false,
  demoFilter: 'all' as const,
  showDemoData: true,
  setDemoFilter: vi.fn(),
  openClientSlideOver: vi.fn(),
  clientSlideOverOpen: false,
  selectedClientId: null,
  closeClientSlideOver: vi.fn(),
  showToast: vi.fn(),
  setActiveTab: vi.fn(),
  setShowDemoData: vi.fn(async () => undefined),
  loadTodayPayload: vi.fn(async () => undefined),
  todayPayload: null,
  todayLoading: false,
  agentKillSwitchActive: false,
}

vi.mock('../src/renderer/store', () => ({
  useStore: (selector?: (state: typeof mockState) => unknown) => {
    if (typeof selector === 'function') return selector(mockState)
    return mockState
  },
}))

beforeEach(() => {
  class ResizeObserverMock {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal('ResizeObserver', ResizeObserverMock)

  window.api = {
    studio: {
      setSettings: vi.fn(async () => ({ ok: true, data: { ok: true } })),
      exportDiagnostics: vi.fn(),
      getStatus: vi.fn(),
      listClients: vi.fn(),
      listProjects: vi.fn(),
      getSettings: vi.fn(),
      onChanged: vi.fn(() => () => undefined),
      chooseProjectsRoot: vi.fn(),
      getProjectsRoot: vi.fn(),
      setProjectsRoot: vi.fn(),
    },
  } as unknown as Window['api']
})

async function expectNoAxeViolations(container: HTMLElement) {
  const results = await axe.run(container, {
    rules: {
      region: { enabled: false },
    },
  })
  expect(results.violations).toEqual([])
}

describe('Phase A accessibility', () => {
  it('HomeView has no axe violations', async () => {
    const { container } = render(<HomeView />)
    await expectNoAxeViolations(container)
  })

  it('SettingsView has no axe violations', async () => {
    const { container } = render(<SettingsView />)
    await expectNoAxeViolations(container)
  })

  it('Home setup state has no axe violations when projects root invalid', async () => {
    mockState.studioStatus = {
      ...mockState.studioStatus!,
      projectsRootValid: false,
      projectsRoot: 'C:/missing',
    }
    const { container } = render(<HomeView />)
    await expectNoAxeViolations(container)
    mockState.studioStatus = {
      schemaVersion: 1,
      dbPath: 'C:/tmp/studio.db',
      projectsRootValid: true,
      projectsRoot: 'C:/projects',
      demoCount: 1,
    }
  })
})
