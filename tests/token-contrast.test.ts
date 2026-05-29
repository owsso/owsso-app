import { describe, it, expect } from 'vitest'

function hexToRgb(hex: string): [number, number, number] {
  const raw = hex.replace('#', '')
  return [
    parseInt(raw.slice(0, 2), 16),
    parseInt(raw.slice(2, 4), 16),
    parseInt(raw.slice(4, 6), 16),
  ]
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const channel = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

function contrastRatio(a: string, b: string): number {
  const l1 = relativeLuminance(hexToRgb(a))
  const l2 = relativeLuminance(hexToRgb(b))
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

describe('studio token contrast (WCAG AA)', () => {
  const darkBg = '161714'
  const panelBg = '1c1d1a'
  const primaryText = 'f5f6f2'
  const mutedText = '9aa095'
  const demoPurple = '9333ea'
  const accent = 'c8f050'

  it('primary text on dark background meets AA (4.5:1)', () => {
    expect(contrastRatio(`#${primaryText}`, `#${darkBg}`)).toBeGreaterThanOrEqual(4.5)
  })

  it('primary text on panel background meets AA', () => {
    expect(contrastRatio(`#${primaryText}`, `#${panelBg}`)).toBeGreaterThanOrEqual(4.5)
  })

  it('muted text on dark background meets AA for large text threshold', () => {
    expect(contrastRatio(`#${mutedText}`, `#${darkBg}`)).toBeGreaterThanOrEqual(3)
  })

  it('demo pill purple on dark panel meets AA for large/bold labels', () => {
    expect(contrastRatio(`#${demoPurple}`, `#${panelBg}`)).toBeGreaterThanOrEqual(3)
  })

  it('accent on dark background meets AA for UI chrome', () => {
    expect(contrastRatio(`#${accent}`, `#${darkBg}`)).toBeGreaterThanOrEqual(3)
  })
})
