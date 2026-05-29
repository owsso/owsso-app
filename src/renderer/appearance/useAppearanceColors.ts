import { useStore } from '../store'

/** Subscribe to appearance changes so components re-read CSS agent colors. */
export function useAppearanceColors(): void {
  useStore((s) => s.appearanceOverrides)
  useStore((s) => s.theme)
}
