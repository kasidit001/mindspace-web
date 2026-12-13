<script setup lang="ts">
// The admin console frame: the app's top bar, then a section menu beside the page. The menu
// is the managed "admin" menu, already filtered by the API to what this role may open, so a
// role with fewer permissions simply sees fewer sections.
const items = useMenu('admin')
const { t } = useLanguage()
const { user } = useAuth()
const { admin } = useSiteConfig()
const navItems = computed(() => items.value.map((i) => ({ key: i.key, to: i.to, label: i.label, icon: i.icon, active: i.active })))
</script>

<template>
  <div class="min-h-app">
    <ShellHeader />
    <div class="flex flex-col desk:flex-row">
      <aside class="rail !flex !h-auto border-b border-r-0 desk:!sticky desk:!h-[calc(100dvh-60px)] desk:border-b-0 desk:border-r max-desk:!w-full max-desk:flex-row max-desk:overflow-x-auto max-desk:!p-2" :aria-label="t('admin.sections')">
        <p class="rail-group max-desk:hidden">{{ t('admin.title') }}</p>
        <UiSideNav v-if="admin" class="max-desk:flex-row" :items="navItems" :label="t('admin.sections')" />
        <span v-else class="px-3 py-1.5 text-sm text-muted">{{ t('admin.loading') }}</span>
        <p v-if="user" class="mt-auto hidden rounded-lg border border-line px-3 py-2 text-label text-muted desk:block">
          {{ t('admin.signedInAs') }}<br>
          <span class="font-extrabold text-ink">{{ user.name }}</span> · <span class="font-mono">{{ user.role }}</span>
        </p>
      </aside>

      <main id="main-content" tabindex="-1" class="mx-auto w-full min-w-0 max-w-[1280px] flex-1 px-5 py-6 focus:outline-none desk:px-10 desk:py-8">
        <slot />
      </main>
    </div>
  </div>
</template>
