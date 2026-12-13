import type { Drill } from '~/types/course'

/** Every lab of every published lesson, flat — the pool the practice queue draws from. */
export function useDrills() {
  const config = useRuntimeConfig()
  const { token } = useAuth()
  // The token matters for accounts assigned to restricted courses: their drills come back too.
  return useFetch<Drill[]>('/api/drills', {
    baseURL: config.public.apiBase,
    key: 'drills',
    headers: computed<Record<string, string>>(() => {
      const headers: Record<string, string> = {}
      if (token.value) headers.Authorization = `Bearer ${token.value}`
      return headers
    }),
    watch: [token],
    default: () => []
  })
}
