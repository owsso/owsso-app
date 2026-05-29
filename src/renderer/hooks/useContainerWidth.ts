import { useEffect, useState, useRef, type RefObject } from 'react'

export function useContainerWidth<T extends HTMLElement>(): {
  ref: RefObject<T | null>
  width: number
} {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const update = (next: number) => {
      setWidth((prev) => (prev === next ? prev : next))
    }

    update(el.clientWidth)
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (entry) update(entry.contentRect.width)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return { ref, width }
}
