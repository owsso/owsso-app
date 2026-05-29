import { test, expect } from '@playwright/test'
import { launchOwssoApp, waitForStudioShell, closeOwssoApp } from './helpers'

test.describe.configure({ mode: 'serial' })

test.describe('Owsso OS smoke paths', () => {
  test('opens Home cockpit with demo studio data', async () => {
    const { app, page } = await launchOwssoApp()
    try {
      await waitForStudioShell(page)
      await expect(page.getByTestId('home-view')).toBeVisible()
      await expect(page.getByRole('heading', { name: 'Home' })).toBeVisible()
    } finally {
      await closeOwssoApp(app)
    }
  })

  test('opens search palette with Ctrl+K', async () => {
    const { app, page } = await launchOwssoApp()
    try {
      await waitForStudioShell(page)
      await page.keyboard.press('Control+K')
      await expect(page.getByTestId('search-palette')).toBeVisible()
      await page.getByPlaceholder('Search clients, projects, tasks, invoices…').fill('Helio')
      await expect(page.locator('#search-results-list')).toBeVisible({ timeout: 10_000 })
    } finally {
      await closeOwssoApp(app)
    }
  })

  test('opens client slide-over from project grid', async () => {
    const { app, page } = await launchOwssoApp()
    try {
      await waitForStudioShell(page)
      await page.getByRole('button', { name: 'Helio Apps', exact: true }).first().click()
      await expect(page.getByTestId('client-slide-over')).toBeVisible()
      await expect(page.getByTestId('client-slide-over').getByRole('heading', { name: 'Helio Apps' })).toBeVisible()
    } finally {
      await closeOwssoApp(app)
    }
  })

  test('creates a project from Business clients', async () => {
    const { app, page } = await launchOwssoApp()
    try {
      await waitForStudioShell(page)
      await page.keyboard.press('Control+1')
      await expect(page.getByRole('heading', { name: 'Business' })).toBeVisible()
      await page.getByRole('button', { name: 'Clients' }).click()
      await page.getByRole('option', { name: /Helio Apps/i }).click()
      await page.getByRole('button', { name: 'Add project' }).click()
      await page.getByRole('dialog', { name: 'New project' }).getByLabel('Name').fill('E2E Launch Checklist')
      await page.getByRole('button', { name: 'Create project' }).click()
      await expect(page.getByText('E2E Launch Checklist')).toBeVisible({ timeout: 10_000 })
    } finally {
      await closeOwssoApp(app)
    }
  })

  test('navigates to Business finance for invoice queue', async () => {
    const { app, page } = await launchOwssoApp()
    try {
      await waitForStudioShell(page)
      await page.keyboard.press('Control+1')
      await expect(page.getByRole('heading', { name: 'Business' })).toBeVisible()
      await page.getByRole('button', { name: 'Finance' }).click()
      await expect(page.getByText('Invoices', { exact: false }).first()).toBeVisible({ timeout: 15_000 })
    } finally {
      await closeOwssoApp(app)
    }
  })

  test('approves a draft invoice in finance', async () => {
    const { app, page } = await launchOwssoApp()
    try {
      await waitForStudioShell(page)
      await page.keyboard.press('Control+1')
      await page.getByRole('button', { name: 'Finance' }).click()
      await page.getByRole('button', { name: /INV-DRAFT-/ }).first().click()
      await page.getByRole('button', { name: /Approve.*PDF/i }).click()
      await expect(page.getByText('Approved', { exact: false }).first()).toBeVisible({ timeout: 10_000 })
    } finally {
      await closeOwssoApp(app)
    }
  })

  test('opens Settings from keyboard shortcut', async () => {
    const { app, page } = await launchOwssoApp()
    try {
      await waitForStudioShell(page)
      await page.keyboard.press('Control+,')
      await expect(page.getByTestId('settings-view')).toBeVisible()
      await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
    } finally {
      await closeOwssoApp(app)
    }
  })
})
