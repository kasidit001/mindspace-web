import type { Drill } from '~/types/course'

/** Every lab of every published lesson, flat — the pool the practice queue draws from. */
export function useDrills() {
  const config = useRuntimeConfig()
  return useFetch<Drill[]>('/api/drills', { baseURL: config.public.apiBase, key: 'drills', default: () => [] })
}
