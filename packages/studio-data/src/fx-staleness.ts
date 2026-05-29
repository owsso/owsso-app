export type FxStalenessLevel = 'fresh' | 'amber' | 'stale'

export interface FxStalenessResult {
  level: FxStalenessLevel
  daysOld: number | null
  suppressConverted: boolean
  showBanner: boolean
  bannerTone: 'none' | 'amber' | 'red'
  message: string | null
}

export function getFxStaleness(
  updatedAtIso: string | null | undefined,
  nowMs: number = Date.now()
): FxStalenessResult {
  if (!updatedAtIso) {
    return {
      level: 'stale',
      daysOld: null,
      suppressConverted: true,
      showBanner: true,
      bannerTone: 'red',
      message: 'Exchange rate never set — update FX in Settings › Finance.',
    }
  }

  const updated = new Date(updatedAtIso).getTime()
  if (Number.isNaN(updated)) {
    return {
      level: 'stale',
      daysOld: null,
      suppressConverted: true,
      showBanner: true,
      bannerTone: 'red',
      message: 'Exchange rate timestamp invalid — update FX in Settings › Finance.',
    }
  }

  const daysOld = Math.floor((nowMs - updated) / 86400000)

  if (daysOld <= 30) {
    return {
      level: 'fresh',
      daysOld,
      suppressConverted: false,
      showBanner: false,
      bannerTone: 'none',
      message: null,
    }
  }

  if (daysOld <= 90) {
    return {
      level: 'amber',
      daysOld,
      suppressConverted: false,
      showBanner: true,
      bannerTone: 'amber',
      message: `FX rate is ${daysOld} days old — update within 90 days for accurate conversions.`,
    }
  }

  return {
    level: 'stale',
    daysOld,
    suppressConverted: true,
    showBanner: true,
    bannerTone: 'red',
    message: `FX rate is ${daysOld} days old — converted totals hidden until you update the rate.`,
  }
}

export function convertCurrency(
  amount: number,
  from: 'USD' | 'EGP',
  to: 'USD' | 'EGP',
  usdEgpRate: number,
  staleness: FxStalenessResult
): number | null {
  if (from === to) return amount
  if (staleness.suppressConverted) return null
  if (from === 'USD' && to === 'EGP') return roundMoney(amount * usdEgpRate)
  if (from === 'EGP' && to === 'USD') return roundMoney(amount / usdEgpRate)
  return null
}

function roundMoney(n: number): number {
  return Math.round(n * 100) / 100
}
