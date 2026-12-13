import { BookOpen, Dumbbell, LayoutDashboard, ShieldCheck, Waypoints } from '@lucide/vue'

/** The app's primary sections — one list, shared by the top bar and the phone
 *  bottom bar so the two can't drift apart. It comes from the managed menu
 *  (/api/menu); the built-in list below is used until that loads or if it can't. */
export function useShellNav() {
  const route = useRoute()
  const { t } = useLanguage()
  const { can } = useAuth()
  const { main } = useSiteConfig()
  const managed = useMenu('main')

  return computed(() => {
    const items = main.value
      ? managed.value.map((item) => ({ to: item.to, label: item.label, icon: item.icon, owns: item.to === '/courses' ? [item.to, '/course'] : [item.to], external: item.external }))
      : [
          { to: '/dashboard', label: t('shell.today'), icon: LayoutDashboard, owns: ['/dashboard', '/my-courses'], external: false },
          { to: '/courses', label: t('shell.courses'), icon: BookOpen, owns: ['/courses', '/course'], external: false },
          { to: '/practice', label: t('shell.practice'), icon: Dumbbell, owns: ['/practice'], external: false },
          { to: '/map', label: t('shell.map'), icon: Waypoints, owns: ['/map'], external: false },
          ...(can('dashboard.view') ? [{ to: '/admin', label: t('shell.admin'), icon: ShieldCheck, owns: ['/admin'], external: false }] : [])
        ]

    return items.map((item) => ({
      ...item,
      active: !item.external && item.owns.some((path) => route.path === path || route.path.startsWith(`${path}/`)),
      // "page" only when the link points at exactly this page; otherwise the
      // section is merely the current one.
      current: route.path === item.to ? ('page' as const) : undefined
    }))
  })
}
