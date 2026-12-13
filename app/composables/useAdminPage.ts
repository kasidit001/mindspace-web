/**
 * Shared plumbing of an admin section: runs `load` once the session is restored (app.vue
 * restores it after first paint, so loading earlier would miss the Authorization header),
 * tracks loading/error state, and turns API failures into toasts.
 */
export function useAdminPage(load: () => Promise<void>) {
  const { token } = useAuth()
  const { t } = useLanguage()
  const toast = useToast()
  const loading = ref(true)
  const loadError = ref(false)

  async function reload() {
    try {
      await load()
      loadError.value = false
    } catch {
      loadError.value = true
    } finally {
      loading.value = false
    }
  }

  watch(token, (value) => { if (value) reload() }, { immediate: true })

  /** Shows the API's own message for a failed action, else a generic one. */
  function fail(err: unknown) {
    toast.error(adminErrorMessage(err, t('admin.errorGeneric')))
  }

  /** Asks before something that cannot be undone. */
  function confirmDelete(message: string): boolean {
    return import.meta.client ? window.confirm(message) : false
  }

  return { loading, loadError, reload, fail, confirmDelete, toast, t }
}
