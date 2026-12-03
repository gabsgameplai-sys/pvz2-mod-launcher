export type ToastKind = 'info' | 'success' | 'error'

export interface ToastItem {
  id: number
  kind: ToastKind
  message: string
}

let items: ToastItem[] = []
let seq = 1
const subscribers = new Set<(items: ToastItem[]) => void>()

function emit(): void {
  for (const fn of subscribers) fn(items)
}

export function dismissToast(id: number): void {
  items = items.filter((i) => i.id !== id)
  emit()
}

export function toast(message: string, kind: ToastKind = 'info'): number {
  const id = seq++
  items = [...items, { id, kind, message }]
  emit()
  setTimeout(() => dismissToast(id), 4000)
  return id
}

export function subscribeToasts(fn: (items: ToastItem[]) => void): () => void {
  subscribers.add(fn)
  fn(items)
  return () => {
    subscribers.delete(fn)
  }
}