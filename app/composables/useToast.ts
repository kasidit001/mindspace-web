export type ToastKind = 'success' | 'error' | 'info'
export interface Toast { id: number; message: string; kind: ToastKind }

const DEFAULT_MS = 4000

/**
 * App-wide toasts, rendered bottom-right by <ToastHost>. The host is mounted
 * once in app.vue, outside <NuxtLayout>/<NuxtPage>, and the queue is
 * `useState`, so a toast pushed right before a navigation (logout, login)
 * survives the page swap instead of unmounting with the page that raised it.
 */
export function useToast() {
  const toasts = useState<Toast[]>('toasts', () => [])

  function dismiss(id: number) {
    toasts.value = toasts.value.filter((x) => x.id !== id)
  }

  function push(message: string, kind: ToastKind = 'info', ms = DEFAULT_MS) {
    // The same message twice in a row (a double click) shows once.
    const same = toasts.value.find((x) => x.message === message && x.kind === kind)
    if (same) return same.id
    const id = Date.now() + Math.random()
    toasts.value = [...toasts.value.slice(-3), { id, message, kind }]
    if (import.meta.client) setTimeout(() => dismiss(id), ms)
    return id
  }

  return { toasts, push, dismiss, success: (m: string) => push(m, 'success'), info: (m: string) => push(m, 'info'), error: (m: string) => push(m, 'error', 6000) }
}
