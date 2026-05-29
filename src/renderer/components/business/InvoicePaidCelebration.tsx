import { useEffect, useState } from 'react'

interface InvoicePaidCelebrationProps {
  invoiceNumber: string | null
  onDismiss: () => void
}

export function InvoicePaidCelebration({ invoiceNumber, onDismiss }: InvoicePaidCelebrationProps) {
  const [visible, setVisible] = useState(Boolean(invoiceNumber))
  const reducedMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  useEffect(() => {
    if (!invoiceNumber) return
    setVisible(true)
    const t = window.setTimeout(() => {
      setVisible(false)
      onDismiss()
    }, reducedMotion ? 1200 : 2400)
    return () => window.clearTimeout(t)
  }, [invoiceNumber, onDismiss, reducedMotion])

  if (!visible || !invoiceNumber) return null

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-16 z-50 flex justify-center px-4"
      role="status"
      aria-live="polite"
    >
      <div
        className={`rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-5 py-3 text-body-sm text-emerald-200 shadow-lg ${
          reducedMotion ? '' : 'animate-pulse'
        }`}
      >
        Invoice {invoiceNumber} marked paid
      </div>
    </div>
  )
}
