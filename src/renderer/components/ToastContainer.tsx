import { useEffect } from 'react'
import { CheckCircle, XCircle, Info, X } from 'lucide-react'
import { useStore, type Toast } from '../store'

function ToastItem({ id, message, type }: Toast) {
  const dismissToast = useStore((s) => s.dismissToast)

  useEffect(() => {
    const timer = setTimeout(() => {
      dismissToast(id)
    }, 4000)
    return () => clearTimeout(timer)
  }, [id, dismissToast])

  const iconMap = {
    success: <CheckCircle className="text-on-track w-4 h-4" />,
    error: <XCircle className="text-behind w-4 h-4" />,
    info: <Info className="text-accent w-4 h-4" />,
  }

  const borderMap = {
    success: 'border-on-track/20 bg-on-track/5',
    error: 'border-behind/20 bg-behind/5',
    info: 'border-accent/20 bg-accent/5',
  }

  return (
    <div
      className={`flex items-center gap-3 rounded-lg border px-4 py-3 shadow-lg backdrop-blur-md animate-toast-in ${borderMap[type]}`}
      role="alert"
    >
      {iconMap[type]}
      <span className="text-body-sm font-semibold text-primary-text">{message}</span>
      <button
        type="button"
        className="ml-auto text-muted hover:text-primary-text transition-colors p-0.5 rounded-md hover:bg-dark/40"
        onClick={() => dismissToast(id)}
        aria-label="Dismiss notification"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  )
}

export function ToastContainer() {
  const toasts = useStore((s) => s.toasts)

  if (toasts.length === 0) return null

  return (
    <div className="fixed top-16 right-6 z-50 flex flex-col gap-2.5 max-w-sm pointer-events-none">
      <div className="flex flex-col gap-2.5 pointer-events-auto">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} {...toast} />
        ))}
      </div>
    </div>
  )
}
