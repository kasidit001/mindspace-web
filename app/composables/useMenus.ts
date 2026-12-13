import {
  BookOpen, Bookmark, Calendar, Circle, CircleHelp, Compass, Dumbbell, FileText, FlaskConical, Flag, Globe, GraduationCap,
  House, Layers, LayoutDashboard, Library, LifeBuoy, ListTree, Map, Megaphone, MessageSquare, Newspaper, Settings,
  ShieldCheck, Sparkles, Star, Trophy, Users, Waypoints, KeyRound, Link
} from '@lucide/vue'
import type { Component } from 'vue'
import type { MenuArea, MenuView, SystemSettings } from '~/types/admin'

const DEFAULT_SETTINGS: SystemSettings = { siteName: 'Mindspace', allowSignup: true, announcement: '' }

/**
 * The icons a menu item can use, by Lucide name. A fixed set rather than the whole library,
 * which would add hundreds of kilobytes to every page for a few navigation glyphs.
 */
export const MENU_ICONS: Record<string, Component> = {
  BookOpen, Bookmark, Calendar, Circle, CircleHelp, Compass, Dumbbell, FileText, FlaskConical, Flag, Globe, GraduationCap,
  House, Layers, LayoutDashboard, Library, LifeBuoy, ListTree, Map, Megaphone, MessageSquare, Newspaper, Settings,
  ShieldCheck, Sparkles, Star, Trophy, Users, Waypoints, KeyRound, Link
}

/** An icon by name (as stored on a menu item); an unknown name falls back to a circle. */
export function menuIcon(name: string): Component {
  return MENU_ICONS[name] ?? Circle
}

/**
 * The navigation and public settings come from mindspace-api (/api/menu, /api/settings), so an
 * admin can change them without a deploy. `loadSiteConfig` runs once from app.vue and again
 * whenever the session changes, because the menu is filtered by who is signed in. Until the
 * first response arrives, or if the API is unreachable, pages fall back to built-in defaults.
 */
export function useSiteConfig() {
  const config = useRuntimeConfig()
  const { token } = useAuth()
  const main = useState<MenuView[] | null>('menu-main', () => null)
  const admin = useState<MenuView[] | null>('menu-admin', () => null)
  const settings = useState<SystemSettings>('site-settings', () => ({ ...DEFAULT_SETTINGS }))

  async function loadSiteConfig() {
    const headers: Record<string, string> = token.value ? { Authorization: `Bearer ${token.value}` } : {}
    const get = <T>(path: string, query?: Record<string, string>) => $fetch<T>(path, { baseURL: config.public.apiBase, headers, query })
    const [m, a, s] = await Promise.allSettled([
      get<MenuView[]>('/api/menu', { area: 'main' }),
      get<MenuView[]>('/api/menu', { area: 'admin' }),
      get<SystemSettings>('/api/settings')
    ])
    if (m.status === 'fulfilled') main.value = m.value
    if (a.status === 'fulfilled') admin.value = a.value
    if (s.status === 'fulfilled') settings.value = s.value
  }

  return { main, admin, settings, loadSiteConfig }
}

/** Items of one area, localised, with an icon component and whether the current route is inside them. */
export function useMenu(area: MenuArea) {
  const { main, admin } = useSiteConfig()
  const { lang } = useLanguage()
  const route = useRoute()

  return computed(() => {
    const items = (area === 'main' ? main.value : admin.value) ?? []
    return items.map((item) => {
      const external = /^https?:\/\//.test(item.path)
      // /admin is a prefix of every admin page, so it is "active" only on exactly itself.
      const exact = item.path === '/admin'
      const active = !external && (route.path === item.path || (!exact && route.path.startsWith(`${item.path}/`)))
      return {
        key: item.key,
        to: item.path,
        external,
        label: (lang.value === 'th' && item.labelTh) || item.labelEn,
        icon: menuIcon(item.icon),
        active,
        current: route.path === item.path ? ('page' as const) : undefined
      }
    })
  })
}
