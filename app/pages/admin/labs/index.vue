<script setup lang="ts">
import { FlaskConical } from '@lucide/vue'
import type { AdminCourse, AdminLessonRow } from '~/types/admin'

definePageMeta({ layout: 'admin', middleware: 'admin', permission: 'labs.manage' })

const api = useAdminApi()

const withLabs = ref<AdminLessonRow[]>([])
const courses = ref<AdminCourse[]>([])
const { loading, loadError, reload, fail, t } = useAdminPage(async () => {
  const [labLessons, allCourses] = await Promise.all([api.labLessons(), api.courses()])
  withLabs.value = labLessons
  courses.value = allCourses
})

/** Lessons with labs grouped by course, in the order the API sends them. */
const groups = computed(() => {
  const map = new Map<number, { title: string; lessons: AdminLessonRow[] }>()
  for (const l of withLabs.value) {
    if (!map.has(l.courseId)) map.set(l.courseId, { title: l.courseTitle, lessons: [] })
    map.get(l.courseId)!.lessons.push(l)
  }
  return [...map.values()]
})

/* Add labs to a lesson that has none yet. */
const pickCourse = ref<number | ''>('')
const pickLessons = ref<AdminLessonRow[]>([])
const pickLesson = ref<number | ''>('')

watch(pickCourse, async (id) => {
  pickLesson.value = ''
  try {
    pickLessons.value = id ? await api.lessons(id) : []
  } catch (err) {
    fail(err)
  }
})
</script>

<template>
  <div>
    <AdminPageHeader :title="t('admin.labs.title')" :subtitle="t('admin.labs.subtitle')" />

    <p v-if="loadError" class="card mb-6 px-5 py-4 text-sm text-problem-ink" role="alert">
      {{ t('admin.loadError') }}
      <UiButton size="sm" class="ml-2" @click="reload()">{{ t('admin.retry') }}</UiButton>
    </p>

    <section class="card mb-6 p-5" aria-labelledby="labs-add">
      <h2 id="labs-add" class="text-base font-bold">{{ t('admin.labs.addTitle') }}</h2>
      <p class="mt-1 text-sm text-muted">{{ t('admin.labs.addBody') }}</p>
      <div class="mt-4 grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <UiField v-slot="{ id }" :label="t('admin.colCourse')">
          <select :id="id" v-model="pickCourse" class="field">
            <option value="">—</option>
            <option v-for="c in courses" :key="c.id" :value="c.id">{{ c.title }}</option>
          </select>
        </UiField>
        <UiField v-slot="{ id }" :label="t('admin.labs.lesson')">
          <select :id="id" v-model="pickLesson" class="field" :disabled="!pickLessons.length">
            <option value="">—</option>
            <option v-for="l in pickLessons" :key="l.id" :value="l.id">{{ l.order }}. {{ l.titleEn }}{{ l.labCount ? ` (${l.labCount})` : '' }}</option>
          </select>
        </UiField>
        <UiButton variant="primary" :to="pickLesson ? `/admin/labs/${pickLesson}` : undefined" :disabled="!pickLesson">{{ t('admin.labs.open') }}</UiButton>
      </div>
    </section>

    <p v-if="loading" class="text-sm text-muted">{{ t('admin.loading') }}</p>
    <p v-else-if="!groups.length" class="card px-5 py-4 text-sm text-muted">{{ t('admin.labs.empty') }}</p>

    <section v-for="g in groups" :key="g.title" class="mb-6">
      <h2 class="mb-2 text-base font-bold">{{ g.title }}</h2>
      <ul class="card divide-y divide-divider">
        <li v-for="l in g.lessons" :key="l.id">
          <NuxtLink :to="`/admin/labs/${l.id}`" class="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-line-soft">
            <FlaskConical :size="15" :stroke-width="2" class="shrink-0 text-muted" aria-hidden="true" />
            <span class="min-w-0 flex-1 truncate font-medium text-ink">{{ l.order }}. {{ l.titleEn }}</span>
            <UiTag>{{ t('admin.lessons.labCount', { n: l.labCount }) }}</UiTag>
          </NuxtLink>
        </li>
      </ul>
    </section>
  </div>
</template>
