import type { Theme } from '../store'
import {
  APPEARANCE_DEFAULTS,
  type AppearanceOverrides,
  type AppearanceScope,
  getDefaultForToken,
} from './defaults'

const MODE_SCOPES: AppearanceScope[] = ['dark', 'light']

function expandHex(hex: string): string | null {
  const raw = hex.trim().replace('#', '')
  if (raw.length === 3) return raw.split('').map((c) => c + c).join('')
  if (raw.length === 6) return raw
  return null
}

export function parseHexRgb(hex: string): [number, number, number] | null {
  const full = expandHex(hex)
  if (!full) return null
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ]
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (value: number) => Math.max(0, Math.min(255, Math.round(value)))
  return `#${[clamp(r), clamp(g), clamp(b)].map((value) => value.toString(16).padStart(2, '0')).join('')}`
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const delta = max - min
  let h = 0
  let s = 0
  const l = (max + min) / 2

  if (delta !== 0) {
    s = delta / (1 - Math.abs(2 * l - 1))
    switch (max) {
      case rn:
        h = ((gn - bn) / delta + (gn < bn ? 6 : 0)) / 6
        break
      case gn:
        h = ((bn - rn) / delta + 2) / 6
        break
      default:
        h = ((rn - gn) / delta + 4) / 6
        break
    }
  }

  return [h * 360, s, l]
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hue = ((h % 360) + 360) % 360
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1))
  const m = l - c / 2

  let rp = 0
  let gp = 0
  let bp = 0
  if (hue < 60) [rp, gp, bp] = [c, x, 0]
  else if (hue < 120) [rp, gp, bp] = [x, c, 0]
  else if (hue < 180) [rp, gp, bp] = [0, c, x]
  else if (hue < 240) [rp, gp, bp] = [0, x, c]
  else if (hue < 300) [rp, gp, bp] = [x, 0, c]
  else [rp, gp, bp] = [c, 0, x]

  return [(rp + m) * 255, (gp + m) * 255, (bp + m) * 255]
}

/** Multiply HSL channels — factors < 1 reduce saturation/lightness. */
export function adjustHexHsl(
  hex: string,
  factors: { saturation?: number; lightness?: number },
): string {
  const rgb = parseHexRgb(hex)
  if (!rgb) return hex
  let [h, s, l] = rgbToHsl(...rgb)
  if (factors.saturation !== undefined) s = Math.max(0, Math.min(1, s * factors.saturation))
  if (factors.lightness !== undefined) l = Math.max(0, Math.min(1, l * factors.lightness))
  return rgbToHex(...hslToRgb(h, s, l))
}

export function mixHex(base: string, tint: string, tintWeight: number): string {
  const baseRgb = parseHexRgb(base)
  const tintRgb = parseHexRgb(tint)
  if (!baseRgb || !tintRgb) return base
  const weight = Math.max(0, Math.min(1, tintWeight))
  return rgbToHex(
    baseRgb[0] + (tintRgb[0] - baseRgb[0]) * weight,
    baseRgb[1] + (tintRgb[1] - baseRgb[1]) * weight,
    baseRgb[2] + (tintRgb[2] - baseRgb[2]) * weight,
  )
}

/** Slightly muted phase label color. */
export function swimLaneLabelColor(phaseColor: string): string {
  return adjustHexHsl(phaseColor, { saturation: 0.78 })
}

/** Subtle phase tint on the lane row — original low-alpha wash. */
export function swimLaneRowBackground(phaseColor: string): string {
  return hexWithAlpha(phaseColor, 10 / 255)
}

export function hexWithAlpha(hex: string, alpha: number): string {
  const normalized = hex.trim()
  if (normalized.startsWith('rgba') || normalized.startsWith('rgb')) {
    return normalized
  }
  const rgb = parseHexRgb(normalized)
  if (!rgb) return normalized
  const [r, g, b] = rgb
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export function tagBackground(color: string, opacity?: number): string {
  const alpha = opacity ?? parseFloat(getColorValue('--tag-bg-opacity') ?? '0.15')
  return hexWithAlpha(color, Number.isFinite(alpha) ? alpha : 0.15)
}

function getColorValue(key: string): string | null {
  if (typeof document === 'undefined') return null
  const val = getComputedStyle(document.documentElement).getPropertyValue(key).trim()
  return val || null
}

export function resolveTokenValue(
  scope: AppearanceScope,
  key: string,
  theme: Theme,
  overrides: AppearanceOverrides,
): string {
  const overrideBucket = overrides[scope]?.[key]
  if (overrideBucket !== undefined) return overrideBucket
  const defaultVal = getDefaultForToken(scope, key)
  if (defaultVal !== undefined) return defaultVal
  if (scope === 'dark' || scope === 'light') {
    return getDefaultForToken(theme, key) ?? ''
  }
  return ''
}

export function applyAppearance(theme: Theme, overrides: AppearanceOverrides): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.dataset.theme = theme

  for (const scope of MODE_SCOPES) {
    for (const [key, value] of Object.entries(APPEARANCE_DEFAULTS[scope])) {
      root.style.setProperty(key, resolveTokenValue(scope, key, theme, overrides))
    }
  }

  for (const [key, value] of Object.entries(APPEARANCE_DEFAULTS.shared)) {
    root.style.setProperty(key, resolveTokenValue('shared', key, theme, overrides))
  }

  for (const [key, value] of Object.entries(APPEARANCE_DEFAULTS.typography)) {
    root.style.setProperty(key, resolveTokenValue('typography', key, theme, overrides))
  }

  syncWindowBackground(root)
}

function syncWindowBackground(root: HTMLElement): void {
  const bg = root.style.getPropertyValue('--theme-dark').trim()
    || getComputedStyle(root).getPropertyValue('--theme-dark').trim()
  if (bg && window.api?.appearance?.syncWindowBg) {
    window.api.appearance.syncWindowBg(bg)
  }
}

export function getEffectiveValue(
  scope: AppearanceScope,
  key: string,
  theme: Theme,
  overrides: AppearanceOverrides,
): string {
  return resolveTokenValue(scope, key, theme, overrides)
}

/** Read a typography token size, e.g. `--text-caption` → `9px`. */
export function getTypographySize(token: string): string {
  const fromDom = getColorValue(token)
  if (fromDom) return fromDom
  const fromDefaults = (APPEARANCE_DEFAULTS.typography as Record<string, string>)[token]
  if (fromDefaults) return fromDefaults
  return '10px'
}

export function getTypographySizePx(token: string): number {
  return parseFloat(getTypographySize(token)) || 10
}
