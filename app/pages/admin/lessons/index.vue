<script setup lang="ts">
import { ArrowDown, ArrowUp, Plus, Trash2 } from '@lucide/vue'
import type { AdminCourse, AdminLessonRow, ContentType } from '~/types/admin'

definePageMeta({ layout: 'admin', middleware: 'admin', permission: 'lessons.manage' })

const api = useAdminApi()
const route = useRoute()

const courses = ref<AdminCourse[]>([])
const queryCourse = Number(route.query.course)
const courseId = ref<number | ''>(Number.isInteger(queryCourse) && queryCourse > 0 ? queryCourse : '')
const lessons = ref<AdminLessonRow[]>([])
const { loading, loadError, reload, fail, confirmDelete, toast, t } = useAdminPage(async () => {
  courses.value = await api.courses()
  if (!courseId.value && courses.value[0]) courseId.value = courses.value[0].id
  await loadLessons()
})

async function loadLessons() {
  lessons.value = courseId.value ? await api.lessons(courseId.value) : []
}

watch(courseId, async (id) => {
  navigateTo({ query: id ? { course: id } : {} }, { replace: true })
  try {
    await loadLessons()
  } catch (err) {
    fail(err)
  }
})

const course = computed(() => courses.value.find((c) => c.id === courseId.value))

/* ---------- create ---------- */
const showCreate = ref(false)
const form = reactive({ titleEn: '', slug: '', contentType: 'article' as ContentType })
const creating = ref(false)

async function create() {
  if (!form.titleEn.trim() || !courseId.value || creating.value) return
  creating.value = true
  try {
    const created = await api.createLesson(courseId.value, {
      titleEn: form.titleEn.trim(),
      contentType: form.contentType,
      ...(form.slug.trim() ? { slug: form.slug.trim() } : {})
    })
    toast.success(t('admin.lessons.created', { title: created.titleEn }))
    await navigateTo(`/admin/lessons/${created.id}`)
  } catch (err) {
    fail(err)
  } finally {
    creating.value = false
  }
}

/* ---------- order & delete ---------- */
const busy = ref<number | null>(null)

async function move(index: number, by: -1 | 1) {
  const next = [...lessons.value]
  const target = index + by
  if (target < 0 || target >= next.length || !courseId.value) return
  ;[next[index], next[target]] = [next[target]!, next[index]!]
  busy.value = next[target]!.id
  try {
    lessons.value = await api.reorderLessons(courseId.value, next.map((l) => l.id))
  } catch (err) {
    fail(err)
  } finally {
    busy.value = null
  }
}

async function remove(lesson: AdminLessonRow) {
  if (!confirmDelete(t('admin.lessons.confirmDelete', { title: lesson.titleEn }))) return
  busy.value = lesson.id
  try {
    await api.deleteLesson(lesson.id)
    lessons.value = lessons.value.filter((l) => l.id !== lesson.id)
    toast.success(t('admin.lessons.deleted', { title: lesson.titleEn }))
  } catch (err) {
    fail(err)
  } finally {
    busy.value = null
  }
}
</script>

<template>
  <div>
    <AdminPageHeader :title="t('admin.lessons.title')" :subtitle="t('admin.lessons.subtitle')">
      <UiButton variant="primary" :disabled="!courseId" @click="showCreate = !showCreate">
        <Plus :size="15" :stroke-width="2" aria-hidden="true" />
        {{ t('admin.lessons.new') }}
      </UiButton>
    </AdminPageHeader>

    <p v-if="loadError" class="card mb-6 px-5 py-4 text-sm text-problem-ink" role="alert">
      {{ t('admin.loadError') }}
      <UiButton size="sm" class="ml-2" @click="reload()">{{ t('admin.retry') }}</UiButton>
    </p>

    <UiField v-slot="{ id }" class="mb-6 max-w-md" :label="t('admin.colCourse')">
      <select :id="id" v-model="courseId" class="field">
        <option v-for="c in courses" :key="c.id" :value="c.id">{{ c.title }}</option>
      </select>
    </UiField>

    <form v-if="showCreate" class="card mb-6 grid gap-4 p-5 sm:grid-cols-3" novalidate @submit.prevent="create">
      <h2 class="text-base font-bold sm:col-span-3">{{ t('admin.lessons.newIn', { course: course?.title ?? '' }) }}</h2>
      <UiField v-slot="{ id }" :label="t('admin.titleEn')">
        <input :id="id" v-model="form.titleEn" class="field" autocomplete="off" required>
      </UiField>
      <UiField v-slot="{ id, describedBy }" :label="t('admin.slug')" :hint="t('admin.slugHint')">
        <input :id="id" v-model="form.slug" class="field font-mono" autocomplete="off" spellcheck="false" :aria-describedby="describedBy">
      </UiField>
      <UiField v-slot="{ id }" :label="t('admin.contentType')">
        <select :id="id" v-model="form.contentType" class="field">
          <option v-for="c in ['article', 'video', 'advlab', 'ctf']" :key="c" :value="c">{{ t(`admin.type.${c}`) }}</option>
        </select>
      </UiField>
      <div class="flex gap-3 sm:col-span-3">
        <UiButton type="submit" variant="primary" :loading="creating" :disabled="!form.titleEn.trim()">{{ t('admin.create') }}</UiButton>
        <UiButton @click="showCreate = false">{{ t('admin.cancel') }}</UiButton>
      </div>
    </form>

    <p v-if="loading" class="text-sm text-muted">{{ t('admin.loading') }}</p>
    <p v-else-if="!lessons.length" class="card px-5 py-4 text-sm text-muted">{{ t('admin.lessons.empty') }}</p>

    <ol v-else class="card divide-y divide-divider">
      <li v-for="(l, i) in lessons" :key="l.id" class="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-line-soft">
        <span class="w-7 shrink-0 text-right font-mono text-label text-muted">{{ i + 1 }}</span>
        <NuxtLink :to="`/admin/lessons/${l.id}`" class="min-w-0 flex-1">
          <span class="block truncate font-medium text-ink">{{ l.titleEn }}</span>
          <span class="text-label text-muted">
            <span class="font-mono">{{ l.slug }}</span> · {{ t(`admin.type.${l.contentType}`) }}<template v-if="l.sectionEn"> · {{ l.sectionEn }}</template><template v-if="l.labCount"> · {{ t('admin.lessons.labCount', { n: l.labCount }) }}</template>
          </span>
        </NuxtLink>
        <div class="flex shrink-0 gap-1.5">
          <UiButton size="sm" icon :disabled="i === 0 || busy !== null" :aria-label="t('admin.moveUp')" @click="move(i, -1)"><ArrowUp :size="14" :stroke-width="2" aria-hidden="true" /></UiButton>
          <UiButton size="sm" icon :disabled="i === lessons.length - 1 || busy !== null" :aria-label="t('admin.moveDown')" @click="move(i, 1)"><ArrowDown :size="14" :stroke-width="2" aria-hidden="true" /></UiButton>
          <UiButton size="sm" variant="danger" icon :disabled="busy === l.id" :aria-label="t('admin.delete')" @click="remove(l)"><Trash2 :size="14" :stroke-width="2" aria-hidden="true" /></UiButton>
        </div>
      </li>
    </ol>
  </div>
</template>
