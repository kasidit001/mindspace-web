import { BookOpen, Dumbbell, LayoutDashboard, ShieldCheck, Waypoints } from '@lucide/vue'

/** The app's primary sections — one list, shared by the top bar and the phone
 *  bottom bar so the two can't drift apart. */
export function useShellNav() {
  const route = useRoute()
  const { t } = useLanguage()
  const { isAdmin } = useAuth()

  return computed(() => {
    const items = [
      { to: '/dashboard', label: t('shell.today'), icon: LayoutDashboard, owns: ['/dashboard', '/my-courses'] },
      { to: '/courses', label: t('shell.courses'), icon: BookOpen, owns: ['/courses'] },
      { to: '/practice', label: t('shell.practice'), icon: Dumbbell, owns: ['/practice'] },
      { to: '/map', label: t('shell.map'), icon: Waypoints, owns: ['/map'] }
    ]
    if (isAdmin.value) items.push({ to: '/admin', label: t('shell.admin'), icon: ShieldCheck, owns: ['/admin'] })

    return items.map((item) => ({
      ...item,
      active: item.owns.some((path) => route.path === path || route.path.startsWith(`${path}/`)),
      // "page" only when the link points at exactly this page; otherwise the
      // section is merely the current one.
      current: route.path === item.to ? ('page' as const) : undefined
    }))
  })
}
