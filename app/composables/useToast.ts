export type ToastKind = 'success' | 'error' | 'info'
export interface Toast { id: number; message: string; kind: ToastKind }

const DEFAULT_MS = 4000

/** App-wide toasts, rendered bottom-right by <ToastHost> (mounted once in app.vue). */
export function useToast() {
  const toasts = useState<Toast[]>('toasts', () => [])

  function dismiss(id: number) {
    toasts.value = toasts.value.filter((x) => x.id !== id)
  }

  function push(message: string, kind: ToastKind = 'info', ms = DEFAULT_MS) {
    const id = Date.now() + Math.random()
    toasts.value = [...toasts.value.slice(-3), { id, message, kind }]
    if (import.meta.client) setTimeout(() => dismiss(id), ms)
    return id
  }

  return { toasts, push, dismiss, success: (m: string) => push(m, 'success'), error: (m: string) => push(m, 'error', 6000) }
}
