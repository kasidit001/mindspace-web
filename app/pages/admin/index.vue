<script setup lang="ts">
import { PERMISSIONS, permKey, type AdminOverview } from '~/types/admin'

definePageMeta({ layout: 'admin', middleware: 'admin', permission: 'dashboard.view' })

const api = useAdminApi()
const { user, can } = useAuth()
const overview = ref<AdminOverview | null>(null)
const { loading, loadError, reload, t } = useAdminPage(async () => {
  overview.value = await api.overview()
})

// A tile appears only when the API sent a number, i.e. the role may open that section.
const tiles = computed(() => {
  const o = overview.value
  if (!o) return []
  const all = [
    { key: 'users', value: o.userCount, to: '/admin/users' },
    { key: 'roles', value: o.roleCount, to: '/admin/roles' },
    { key: 'courses', value: o.courseCount === null ? null : `${o.publishedCourseCount}/${o.courseCount}`, to: '/admin/courses' },
    { key: 'restricted', value: o.restrictedCourseCount, to: '/admin/courses' },
    { key: 'lessons', value: o.lessonCount, to: '/admin/lessons' },
    { key: 'labs', value: o.labCount, to: '/admin/labs' },
    { key: 'menus', value: o.menuCount, to: '/admin/menus' }
  ]
  return all.filter((x) => x.value !== null)
})
</script>

<template>
  <div>
    <AdminPageHeader :title="t('admin.title')" :subtitle="t('admin.overviewSubtitle')" />

    <p v-if="loadError" class="card mb-6 px-5 py-4 text-sm text-problem-ink" role="alert">
      {{ t('admin.loadError') }}
      <UiButton size="sm" class="ml-2" @click="reload()">{{ t('admin.retry') }}</UiButton>
    </p>

    <dl v-if="tiles.length" class="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
      <NuxtLink v-for="s in tiles" :key="s.key" :to="s.to" class="card px-4 py-3 transition-colors hover:bg-line-soft">
        <dt class="text-label text-muted">{{ t(`admin.stat.${s.key}`) }}</dt>
        <dd class="mt-1 text-2xl font-bold tabular-nums">{{ s.value }}</dd>
      </NuxtLink>
    </dl>
    <p v-else-if="!loading && !loadError" class="card px-5 py-4 text-sm text-muted">{{ t('admin.noStats') }}</p>

    <section class="card mt-6 p-5" aria-labelledby="admin-access-heading">
      <h2 id="admin-access-heading" class="text-base font-bold">{{ t('admin.yourAccess') }}</h2>
      <p class="mt-1 text-sm text-muted">{{ t('admin.yourAccessBody', { role: user?.role ?? '' }) }}</p>
      <ul class="mt-4 grid gap-2 sm:grid-cols-2">
        <li v-for="p in PERMISSIONS" :key="p" class="flex items-start gap-2.5 rounded-lg border border-line px-3 py-2" :class="can(p) ? '' : 'opacity-50'">
          <span class="mt-0.5 text-label font-bold" :class="can(p) ? 'text-action-ink' : 'text-muted'" aria-hidden="true">{{ can(p) ? '✓' : '–' }}</span>
          <span class="min-w-0">
            <span class="block font-medium">{{ t(`admin.perm.${permKey(p)}`) }}</span>
            <span class="text-label text-muted">{{ t(`admin.permHelp.${permKey(p)}`) }}</span>
          </span>
          <span class="sr-only">{{ can(p) ? t('admin.allowed') : t('admin.notAllowed') }}</span>
        </li>
      </ul>
    </section>
  </div>
</template>
