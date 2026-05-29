import { test, expect } from '@playwright/test'
import { launchOwssoApp, waitForStudioShell, closeOwssoApp, runAxeAudit } from './helpers'

test.describe.configure({ mode: 'serial' })

test.describe('axe-core accessibility smoke', () => {
  test('Home view has no serious axe violations', async () => {
    const { app, page } = await launchOwssoApp()
    try {
      await waitForStudioShell(page)
      await expect(page.getByTestId('home-view')).toBeVisible()

      const results = await runAxeAudit(page)
      const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
      expect(serious, JSON.stringify(serious, null, 2)).toEqual([])
    } finally {
      await closeOwssoApp(app)
    }
  })

  test('Settings view has no serious axe violations', async () => {
    const { app, page } = await launchOwssoApp()
    try {
      await waitForStudioShell(page)
      await page.keyboard.press('Control+,')
      await expect(page.getByTestId('settings-view')).toBeVisible()

      const results = await runAxeAudit(page)
      const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
      expect(serious, JSON.stringify(serious, null, 2)).toEqual([])
    } finally {
      await closeOwssoApp(app)
    }
  })
})
