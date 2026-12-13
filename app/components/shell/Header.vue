<script setup lang="ts">
import { Menu, Moon, Search, Sparkles, Sun } from '@lucide/vue'

// The reference's top bar: brand on the left, the sections as one row of
// buttons (the current one pressed in green), then search, language, theme.
// Below `lg` the sections and the course tree move into a drawer.
const nav = useShellNav()
const { t } = useLanguage()
const { theme, toggle: toggleTheme } = useTheme()
const paletteOpen = useCommandPaletteOpen()
const tutorOpen = useChatDrawerOpen()
const route = useRoute()
const course = useCurrentCourse()
const { settings } = useSiteConfig()

const menuOpen = ref(false)
watch(() => route.fullPath, () => { menuOpen.value = false })
const isWide = useMediaQuery('(min-width: 1200px)')
watch(isWide, (wide) => { if (wide) menuOpen.value = false })
</script>

<template>
  <p v-if="settings.announcement" class="announce" role="status">{{ settings.announcement }}</p>
  <header class="topbar">
    <a href="#main-content" class="btn btn-primary btn-sm sr-only focus:not-sr-only focus:!absolute focus:left-2 focus:top-2 focus:z-50">
      {{ t('shell.skipToContent') }}
    </a>

    <button type="button" class="glass mr-3 grid size-9 shrink-0 place-items-center desk:hidden" :aria-label="t('shell.menu')" @click="menuOpen = true">
      <Menu :size="17" :stroke-width="2" aria-hidden="true" />
    </button>

    <NuxtLink to="/" class="shrink-0 max-desk:mr-4">
      <AppLogo size="sm" compact />
    </NuxtLink>

    <nav class="ml-auto hidden translate-x-[-20px] gap-[18px] desk:flex" :aria-label="t('shell.primaryNav')">
      <NuxtLink
        v-for="item in nav"
        :key="item.to"
        :to="item.to"
        class="nav-tab"
        :class="{ 'nav-tab-active': item.active }"
        :aria-current="item.current ?? (item.active ? 'true' : undefined)"
      >
        <component :is="item.icon" :size="16" :stroke-width="2" aria-hidden="true" />
        {{ item.label }}
      </NuxtLink>
    </nav>

    <button
      type="button"
      class="glass ml-auto flex h-[34px] w-[330px] min-w-9 items-center gap-2.5 pl-3 pr-[7px] text-left max-desk:w-[260px] max-desk:flex-none max-sm:w-9 max-sm:justify-center max-sm:px-0"
      :aria-label="t('shell.search')"
      @click="paletteOpen = true"
    >
      <Search :size="15" :stroke-width="2" aria-hidden="true" />
      <span class="min-w-0 flex-1 truncate text-[13px] text-muted-2 max-sm:hidden">{{ t('shell.search') }}</span>
      <UiKbd class="max-sm:hidden [@media(hover:none)]:hidden">⌘K</UiKbd>
    </button>

    <button
      type="button"
      class="glass ml-3 grid size-[34px] place-items-center max-md:hidden"
      :class="{ '!bg-tutor': tutorOpen }"
      :aria-pressed="tutorOpen"
      :aria-label="t('shell.tutor')"
      :title="t('shell.tutor')"
      @click="tutorOpen = !tutorOpen"
    >
      <Sparkles :size="15" :stroke-width="2" aria-hidden="true" />
    </button>

    <div class="ml-3 max-sm:ml-2"><LanguageSwitcher /></div>

    <button
      type="button"
      class="glass group ml-2 grid size-[34px] place-items-center"
      :aria-label="theme === 'dark' ? t('nav.switchToLight') : t('nav.switchToDark')"
      @click="toggleTheme"
    >
      <component :is="theme === 'dark' ? Sun : Moon" :size="16" :stroke-width="2" class="transition-transform duration-[450ms] ease-spring group-hover:-rotate-[18deg]" />
    </button>

    <ShellProfileMenu class="ml-4 shrink-0 max-sm:ml-2" />

    <UiDrawer v-model="menuOpen" side="left" :title="t('shell.menu')" flush>
      <div class="scrollbar-thin h-full overflow-y-auto px-4 pb-4 pt-3">
        <nav class="mb-3.5 grid grid-cols-2 gap-1.5 border-b border-line pb-3.5" :aria-label="t('shell.primaryNav')">
          <NuxtLink v-for="item in nav" :key="item.to" :to="item.to" class="nav-tab !h-[34px] !justify-start !gap-2 !px-2.5 !text-[13px]" :class="{ 'nav-tab-active': item.active }">
            <component :is="item.icon" :size="15" :stroke-width="2" aria-hidden="true" />
            {{ item.label }}
          </NuxtLink>
        </nav>
        <CourseRail v-if="course" :course="course" />
      </div>
    </UiDrawer>
  </header>
</template>
