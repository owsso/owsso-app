import { describe, it, expect } from 'vitest'
import { getFxStaleness, convertCurrency } from '../src/fx-staleness.js'

describe('fx staleness engine', () => {
  const now = new Date('2026-05-26T12:00:00.000Z').getTime()

  it('treats missing timestamp as stale with suppressed conversions', () => {
    const result = getFxStaleness(null, now)
    expect(result.level).toBe('stale')
    expect(result.suppressConverted).toBe(true)
    expect(result.bannerTone).toBe('red')
    expect(convertCurrency(100, 'USD', 'EGP', 48.5, result)).toBeNull()
  })

  it('allows conversions within 30 days', () => {
    const updated = new Date(now - 10 * 86400000).toISOString()
    const result = getFxStaleness(updated, now)
    expect(result.level).toBe('fresh')
    expect(result.suppressConverted).toBe(false)
    expect(convertCurrency(100, 'USD', 'EGP', 48.5, result)).toBe(4850)
  })

  it('shows amber warning between 31 and 90 days without suppressing', () => {
    const updated = new Date(now - 45 * 86400000).toISOString()
    const result = getFxStaleness(updated, now)
    expect(result.level).toBe('amber')
    expect(result.showBanner).toBe(true)
    expect(result.suppressConverted).toBe(false)
    expect(convertCurrency(100, 'USD', 'EGP', 48.5, result)).toBe(4850)
  })

  it('suppresses converted totals after 90 days', () => {
    const updated = new Date(now - 120 * 86400000).toISOString()
    const result = getFxStaleness(updated, now)
    expect(result.level).toBe('stale')
    expect(result.suppressConverted).toBe(true)
    expect(result.bannerTone).toBe('red')
    expect(convertCurrency(200, 'USD', 'EGP', 50, result)).toBeNull()
  })
})
