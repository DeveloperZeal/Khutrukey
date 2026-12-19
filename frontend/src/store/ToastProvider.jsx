import { useCallback, useRef, useState } from 'react'
import { ToastContext } from './toast-context'
import Icon from '../components/ui/Icon'

export default function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const idRef = useRef(0)

  const dismiss = useCallback((id) => setToasts((prev) => prev.filter((toast) => toast.id !== id)), [])

  const push = useCallback(
    (message, tone = 'success') => {
      const id = ++idRef.current
      setToasts((prev) => [...prev, { id, message, tone }])
      setTimeout(() => dismiss(id), 4200)
    },
    [dismiss],
  )

  return (
    <ToastContext value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((toast) => (
          <div className={`toast toast--${toast.tone}`} key={toast.id}>
            <Icon name={toast.tone === 'error' ? 'alert' : 'check'} size={16} />
            <span>{toast.message}</span>
            <button type="button" className="icon-btn icon-btn--sm" onClick={() => dismiss(toast.id)} aria-label="Dismiss">
              <Icon name="close" size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext>
  )
}
