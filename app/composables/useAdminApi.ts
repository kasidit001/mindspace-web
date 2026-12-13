import type {
  AdminCourse,
  AdminCourseInput,
  AdminLab,
  AdminLesson,
  AdminLessonInput,
  AdminLessonRow,
  AdminMenu,
  AdminMenuInput,
  AdminOverview,
  AdminRole,
  AdminUser,
  SystemSettings
} from '~/types/admin'

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'

/**
 * Calls mindspace-api's /api/admin/*. The API checks the caller's permission
 * server-side on every call; the page middleware is just a UI convenience.
 * Every call sends the session token as a Bearer header.
 */
export function useAdminApi() {
  const config = useRuntimeConfig()
  const { token } = useAuth()

  function call<T>(path: string, options: { method?: Method; body?: unknown; query?: Record<string, string> } = {}) {
    return $fetch<T>(`/api/admin${path}`, {
      baseURL: config.public.apiBase,
      method: options.method ?? 'GET',
      body: options.body as Record<string, unknown> | undefined,
      query: options.query,
      headers: token.value ? { Authorization: `Bearer ${token.value}` } : {}
    })
  }

  return {
    overview: () => call<AdminOverview>('/overview'),

    users: () => call<AdminUser[]>('/users'),
    createUser: (body: { name: string; email: string; password: string; role: string }) => call<AdminUser>('/users', { method: 'POST', body }),
    deleteUser: (id: number, password: string) => call<void>(`/users/${id}`, { method: 'DELETE', body: { password } }),
    updateUser: (id: number, body: { name?: string; role?: string; password?: string }) => call<AdminUser>(`/users/${id}`, { method: 'PATCH', body }),
    setUserCourses: (id: number, courseIds: number[]) => call<AdminUser>(`/users/${id}/courses`, { method: 'PUT', body: { courseIds } }),

    roles: () => call<{ roles: AdminRole[]; permissions: string[] }>('/roles'),
    createRole: (body: { name: string; description?: string; permissions: string[] }) => call<AdminRole>('/roles', { method: 'POST', body }),
    updateRole: (id: number, body: { description?: string | null; permissions?: string[] }) => call<AdminRole>(`/roles/${id}`, { method: 'PATCH', body }),
    deleteRole: (id: number) => call<void>(`/roles/${id}`, { method: 'DELETE' }),

    courses: () => call<AdminCourse[]>('/courses'),
    createCourse: (body: AdminCourseInput) => call<AdminCourse>('/courses', { method: 'POST', body }),
    updateCourse: (id: number, body: AdminCourseInput) => call<AdminCourse>(`/courses/${id}`, { method: 'PATCH', body }),
    setCoursePublished: (id: number, published: boolean) => call<AdminCourse>(`/courses/${id}`, { method: 'PATCH', body: { published } }),
    deleteCourse: (id: number) => call<void>(`/courses/${id}`, { method: 'DELETE' }),

    lessons: (courseId?: number) => call<AdminLessonRow[]>('/lessons', { query: courseId ? { courseId: String(courseId) } : undefined }),
    lesson: (id: number) => call<AdminLesson>(`/lessons/${id}`),
    createLesson: (courseId: number, body: AdminLessonInput) => call<AdminLesson>(`/courses/${courseId}/lessons`, { method: 'POST', body }),
    updateLesson: (id: number, body: AdminLessonInput) => call<AdminLesson>(`/lessons/${id}`, { method: 'PATCH', body }),
    deleteLesson: (id: number) => call<void>(`/lessons/${id}`, { method: 'DELETE' }),
    reorderLessons: (courseId: number, ids: number[]) => call<AdminLessonRow[]>(`/courses/${courseId}/lessons/order`, { method: 'PUT', body: { ids } }),

    labLessons: () => call<AdminLessonRow[]>('/labs'),
    setLabs: (lessonId: number, labs: AdminLab[]) => call<AdminLesson>(`/lessons/${lessonId}/labs`, { method: 'PUT', body: { labs } }),

    menus: () => call<AdminMenu[]>('/menus'),
    createMenu: (body: AdminMenuInput) => call<AdminMenu>('/menus', { method: 'POST', body }),
    updateMenu: (id: number, body: AdminMenuInput) => call<AdminMenu>(`/menus/${id}`, { method: 'PATCH', body }),
    deleteMenu: (id: number) => call<void>(`/menus/${id}`, { method: 'DELETE' }),
    reorderMenus: (ids: number[]) => call<AdminMenu[]>('/menus/order', { method: 'PUT', body: { ids } }),

    settings: () => call<SystemSettings>('/settings'),
    updateSettings: (body: Partial<SystemSettings>) => call<SystemSettings>('/settings', { method: 'PUT', body })
  }
}

/** The API's own message for a failed call (`{ message }`), else a generic fallback. */
export function adminErrorMessage(err: unknown, fallback: string): string {
  const e = err as { data?: { message?: string } } | null
  return e?.data?.message || fallback
}
