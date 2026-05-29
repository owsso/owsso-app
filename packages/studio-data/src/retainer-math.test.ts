import { describe, it, expect } from 'vitest'
import {
  addMonthsPreserveDay,
  resolveCurrentPeriod,
  periodElapsedPercent,
  isPeriodClosed,
  computeHoursBurnPercent,
  shouldWarn80,
} from '../src/retainer-math.js'

describe('retainer-math', () => {
  it('addMonthsPreserveDay clamps Jan 31 to Feb 28 in non-leap year', () => {
    const anchor = new Date(Date.UTC(2025, 0, 31))
    const next = addMonthsPreserveDay(anchor, 1)
    expect(next.getUTCMonth()).toBe(1)
    expect(next.getUTCDate()).toBe(28)
  })

  it('addMonthsPreserveDay clamps Jan 31 to Feb 29 in leap year', () => {
    const anchor = new Date(Date.UTC(2024, 0, 31))
    const next = addMonthsPreserveDay(anchor, 1)
    expect(next.getUTCMonth()).toBe(1)
    expect(next.getUTCDate()).toBe(29)
  })

  it('resolveCurrentPeriod advances across month-end anniversaries', () => {
    const anchor = new Date(Date.UTC(2024, 0, 31))
    const now = new Date(Date.UTC(2024, 4, 15))
    const { periodStart, periodEnd } = resolveCurrentPeriod(anchor, now)
    expect(periodStart.getUTCMonth()).toBe(3)
    expect(periodStart.getUTCDate()).toBe(30)
    expect(periodEnd.getUTCMonth()).toBe(4)
    expect(periodEnd.getUTCDate()).toBe(31)
  })

  it('periodElapsedPercent is 50% at midpoint', () => {
    const start = new Date(Date.UTC(2026, 0, 1))
    const end = new Date(Date.UTC(2026, 1, 1))
    const mid = new Date(Date.UTC(2026, 0, 16, 12))
    expect(periodElapsedPercent(start, end, mid)).toBe(50)
  })

  it('isPeriodClosed after period end', () => {
    const end = new Date(Date.UTC(2026, 2, 1))
    expect(isPeriodClosed(end, new Date(Date.UTC(2026, 2, 1, 0, 0, 1)))).toBe(true)
  })

  it('shouldWarn80 when hours exceed linear pace or hit 80%', () => {
    expect(shouldWarn80(85, 40, 40)).toBe(true)
    expect(shouldWarn80(65, 40, 40)).toBe(true)
    expect(shouldWarn80(45, 50, 40)).toBe(false)
    expect(shouldWarn80(null, 50, 40)).toBe(false)
  })

  it('computeHoursBurnPercent caps at 100', () => {
    expect(computeHoursBurnPercent(50, 40)).toBe(100)
  })
})
