import type { Permission } from '~/types/admin'

// Guards the admin pages. A page names the permission it needs with
// `definePageMeta({ permission: 'users.manage' })`; without one it needs
// `dashboard.view`. This is a UI convenience, NOT access control: the
// permissions come from a client-held session, so anyone could tamper with
// them in devtools. The real check is on the API, which verifies the caller's
// permission server-side on every /api/admin call.
export default defineNuxtRouteMiddleware((to) => {
  if (!import.meta.client) return
  const { user, can, hydrate } = useAuth()
  // Route middleware runs before app.vue's onMounted restores the session, so
  // restore it here (synchronously, from the local cache) or a direct visit
  // would always look logged out.
  hydrate()
  if (!user.value) return navigateTo('/login')

  const needed = (to.meta.permission as Permission | undefined) ?? 'dashboard.view'
  if (can(needed)) return
  // Signed in with some admin access, but not to this section: send them to the overview.
  return navigateTo(can('dashboard.view') ? '/admin' : '/')
})
