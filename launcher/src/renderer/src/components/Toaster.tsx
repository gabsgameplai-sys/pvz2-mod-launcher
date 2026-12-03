import { useEffect, useState } from 'react'
import { dismissToast, subscribeToasts, type ToastItem } from '../toast'

export function Toaster(): JSX.Element {
  const [items, setItems] = useState<ToastItem[]>([])

  useEffect(() => subscribeToasts(setItems), [])

  return (
    <div className="toaster" role="status" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={'toast ' + t.kind} onClick={() => dismissToast(t.id)}>
          <span className="toast-icon" aria-hidden="true">
            {t.kind === 'error' ? '⚠️' : t.kind === 'success' ? '✅' : 'ℹ️'}
          </span>
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  )
}