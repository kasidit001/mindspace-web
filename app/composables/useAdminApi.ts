import type { AdminCourse, AdminOverview, AdminUser } from '~/types/admin'

/**
 * Calls mindspace-api's /api/admin/* (SYSTEM_ADMIN only — the API checks the
 * role server-side on every call; this page's route middleware is just a UI
 * convenience). Every call sends the session token as a Bearer header.
 */
export function useAdminApi() {
  const config = useRuntimeConfig()
  const { token } = useAuth()

  function call<T>(path: string, options: { method?: 'GET' | 'POST' | 'PATCH' | 'PUT'; body?: Record<string, unknown> } = {}) {
    return $fetch<T>(`/api/admin${path}`, {
      baseURL: config.public.apiBase,
      method: options.method ?? 'GET',
      body: options.body,
      headers: token.value ? { Authorization: `Bearer ${token.value}` } : {}
    })
  }

  return {
    overview: () => call<AdminOverview>('/overview'),
    users: () => call<AdminUser[]>('/users'),
    courses: () => call<AdminCourse[]>('/courses'),
    createUser: (body: { name: string; email: string; password: string; role: string }) =>
      call<AdminUser>('/users', { method: 'POST', body }),
    updateUser: (id: string, body: { name?: string; role?: string; password?: string }) =>
      call<AdminUser>(`/users/${id}`, { method: 'PATCH', body }),
    setUserCourses: (id: string, courseIds: string[]) =>
      call<AdminUser>(`/users/${id}/courses`, { method: 'PUT', body: { courseIds } }),
    setCoursePublished: (id: string, published: boolean) =>
      call<AdminCourse>(`/courses/${id}`, { method: 'PATCH', body: { published } })
  }
}

/** The API's own message for a failed call (`{ message }`), else a generic fallback. */
export function adminErrorMessage(err: unknown, fallback: string): string {
  const e = err as { data?: { message?: string } } | null
  return e?.data?.message || fallback
}
