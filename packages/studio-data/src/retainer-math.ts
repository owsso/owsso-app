/** Contract anniversary + pro-rata period math (UTC-safe date parts). */

export function parseUtcDate(iso: string): Date {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) throw new Error(`Invalid date: ${iso}`)
  return d
}

/** Add N months from anchor, preserving anchor day-of-month (31st → month-end). */
export function addMonthsFromAnchor(anchor: Date, months: number): Date {
  const day = anchor.getUTCDate()
  const cursor = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth() + months, 1))
  const lastDay = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 0)).getUTCDate()
  cursor.setUTCDate(Math.min(day, lastDay))
  return cursor
}

/** @deprecated alias — prefer addMonthsFromAnchor for contract math */
export function addMonthsPreserveDay(date: Date, months: number): Date {
  return addMonthsFromAnchor(date, months)
}

export function periodElapsedPercent(periodStart: Date, periodEnd: Date, now: Date = new Date()): number {
  const start = periodStart.getTime()
  const end = periodEnd.getTime()
  if (end <= start) return 0
  const t = Math.min(end, Math.max(start, now.getTime()))
  return Math.min(100, Math.max(0, Math.round(((t - start) / (end - start)) * 100)))
}

export function isPeriodClosed(periodEnd: Date, now: Date = new Date()): boolean {
  return now.getTime() >= periodEnd.getTime()
}

/**
 * Resolve the billing window containing `now`, anchored on contract start.
 * Period end is exclusive (next anniversary midnight UTC).
 */
export function resolveCurrentPeriod(
  anchorStart: Date,
  now: Date = new Date()
): { periodStart: Date; periodEnd: Date } {
  if (now.getTime() < anchorStart.getTime()) {
    return { periodStart: new Date(anchorStart), periodEnd: addMonthsFromAnchor(anchorStart, 1) }
  }

  for (let n = 0; n < 2400; n++) {
    const periodStart = addMonthsFromAnchor(anchorStart, n)
    const periodEnd = addMonthsFromAnchor(anchorStart, n + 1)
    if (now.getTime() < periodEnd.getTime()) {
      return { periodStart, periodEnd }
    }
  }

  const periodStart = addMonthsFromAnchor(anchorStart, 2400)
  return { periodStart, periodEnd: addMonthsFromAnchor(anchorStart, 2401) }
}

export function computeHoursBurnPercent(hoursUsed: number, hoursCap: number | null): number | null {
  if (hoursCap == null || hoursCap <= 0) return null
  return Math.min(100, Math.max(0, Math.round((hoursUsed / hoursCap) * 100)))
}

/** True when hours consumption is ahead of linear schedule or at/above 80% cap. */
export function shouldWarn80(
  hoursBurnPercent: number | null,
  elapsedPercent: number,
  hoursCap: number | null
): boolean {
  if (hoursCap == null || hoursBurnPercent == null) return false
  if (hoursBurnPercent >= 80) return true
  return hoursBurnPercent > elapsedPercent + 10 && hoursBurnPercent >= 50
}

export function formatExhaustLabel(periodEnd: Date): string {
  return periodEnd.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}
