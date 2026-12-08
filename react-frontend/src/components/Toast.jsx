import { useEffect } from 'react'

// Small top-right corner popup. Auto-hides after `duration` ms; the ×
// closes it early. `tone` is 'success' or 'error'.
export default function Toast({ show, tone = 'success', onClose, duration = 3000, children }) {
  useEffect(() => {
    if (!show) return
    const t = setTimeout(onClose, duration)
    return () => clearTimeout(t)
  }, [show, onClose, duration])

  if (!show) return null

  const colors =
    tone === 'error'
      ? 'bg-red-50 border-red-200 text-red-800'
      : 'bg-green-50 border-green-200 text-green-800'

  return (
    <div
      role="status"
      className={`fixed top-4 right-4 z-[60] max-w-sm w-[calc(100%-2rem)] sm:w-auto rounded-xl border shadow-lg p-4 text-sm animate-toast-in ${colors}`}
    >
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">{children}</div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="font-bold leading-none opacity-60 hover:opacity-100 shrink-0"
        >
          ×
        </button>
      </div>
    </div>
  )
}
