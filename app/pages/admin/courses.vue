<script setup lang="ts">
import { Globe, Lock, Pencil, Plus, Trash2 } from '@lucide/vue'
import type { AdminCourse } from '~/types/admin'

definePageMeta({ layout: 'admin', middleware: 'admin', permission: 'courses.manage' })

const api = useAdminApi()
const { can } = useAuth()

const courses = ref<AdminCourse[]>([])
const { loading, loadError, reload, fail, confirmDelete, toast, t } = useAdminPage(async () => {
  courses.value = await api.courses()
})

/** The form is the same for a new course and an edit; `editingId` null means "new". */
const showForm = ref(false)
const editingId = ref<string | null>(null)
const form = reactive({ title: '', slug: '', descriptionEn: '', descriptionTh: '' })
const saving = ref(false)
const busy = ref<string | null>(null)

function openNew() {
  editingId.value = null
  Object.assign(form, { title: '', slug: '', descriptionEn: '', descriptionTh: '' })
  showForm.value = true
}

function openEdit(c: AdminCourse) {
  editingId.value = c.id
  Object.assign(form, { title: c.title, slug: c.slug, descriptionEn: c.descriptionEn ?? '', descriptionTh: c.descriptionTh ?? '' })
  showForm.value = true
}

async function save() {
  if (!form.title.trim() || saving.value) return
  saving.value = true
  const body = {
    title: form.title.trim(),
    descriptionEn: form.descriptionEn.trim() || null,
    descriptionTh: form.descriptionTh.trim() || null,
    ...(form.slug.trim() ? { slug: form.slug.trim() } : {})
  }
  try {
    if (editingId.value) {
      const next = await api.updateCourse(editingId.value, body)
      courses.value = courses.value.map((c) => (c.id === next.id ? next : c))
      toast.success(t('admin.courses.saved', { title: next.title }))
    } else {
      const created = await api.createCourse(body)
      courses.value = [...courses.value, created]
      toast.success(t('admin.courses.created', { title: created.title }))
    }
    showForm.value = false
  } catch (err) {
    fail(err)
  } finally {
    saving.value = false
  }
}

async function togglePublished(course: AdminCourse) {
  busy.value = course.id
  try {
    const next = await api.setCoursePublished(course.id, !course.published)
    courses.value = courses.value.map((c) => (c.id === next.id ? next : c))
    toast.success(t(next.published ? 'admin.publishedToast' : 'admin.unpublishedToast', { title: next.title }))
  } catch (err) {
    fail(err)
  } finally {
    busy.value = null
  }
}

async function remove(course: AdminCourse) {
  if (!confirmDelete(t('admin.courses.confirmDelete', { title: course.title, n: course.lessonCount }))) return
  busy.value = course.id
  try {
    await api.deleteCourse(course.id)
    courses.value = courses.value.filter((c) => c.id !== course.id)
    toast.success(t('admin.courses.deleted', { title: course.title }))
  } catch (err) {
    fail(err)
  } finally {
    busy.value = null
  }
}
</script>

<template>
  <div>
    <AdminPageHeader :title="t('admin.courses.title')" :subtitle="t('admin.courses.subtitle')">
      <UiButton variant="primary" @click="openNew">
        <Plus :size="15" :stroke-width="2" aria-hidden="true" />
        {{ t('admin.courses.new') }}
      </UiButton>
    </AdminPageHeader>

    <p v-if="loadError" class="card mb-6 px-5 py-4 text-sm text-problem-ink" role="alert">
      {{ t('admin.loadError') }}
      <UiButton size="sm" class="ml-2" @click="reload()">{{ t('admin.retry') }}</UiButton>
    </p>

    <form v-if="showForm" class="card mb-6 grid gap-4 p-5 sm:grid-cols-2" novalidate @submit.prevent="save">
      <h2 class="text-base font-bold sm:col-span-2">{{ editingId ? t('admin.courses.edit') : t('admin.courses.new') }}</h2>
      <UiField v-slot="{ id }" :label="t('admin.courses.name')">
        <input :id="id" v-model="form.title" class="field" autocomplete="off" required>
      </UiField>
      <UiField v-slot="{ id, describedBy }" :label="t('admin.slug')" :hint="editingId ? t('admin.courses.slugChange') : t('admin.slugHint')">
        <input :id="id" v-model="form.slug" class="field font-mono" autocomplete="off" spellcheck="false" :aria-describedby="describedBy">
      </UiField>
      <UiField v-slot="{ id }" :label="t('admin.descriptionEn')">
        <textarea :id="id" v-model="form.descriptionEn" class="field min-h-24" />
      </UiField>
      <UiField v-slot="{ id }" :label="t('admin.descriptionTh')">
        <textarea :id="id" v-model="form.descriptionTh" class="field min-h-24" />
      </UiField>
      <div class="flex gap-3 sm:col-span-2">
        <UiButton type="submit" variant="primary" :loading="saving" :disabled="!form.title.trim()">{{ t('admin.save') }}</UiButton>
        <UiButton @click="showForm = false">{{ t('admin.cancel') }}</UiButton>
      </div>
    </form>

    <div class="card overflow-x-auto">
      <table class="w-full min-w-[720px] text-left text-sm">
        <thead class="border-b border-line text-xs uppercase tracking-wide text-muted">
          <tr>
            <th class="px-5 py-3 font-medium">{{ t('admin.colCourse') }}</th>
            <th class="px-5 py-3 font-medium">{{ t('admin.colAccess') }}</th>
            <th class="px-5 py-3 font-medium">{{ t('admin.colStatus') }}</th>
            <th class="px-5 py-3 text-right font-medium">{{ t('admin.colActions') }}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-divider">
          <tr v-if="loading"><td colspan="4" class="px-5 py-6 text-muted">{{ t('admin.loading') }}</td></tr>
          <tr v-for="c in courses" :key="c.id" class="transition-colors hover:bg-line-soft">
            <td class="px-5 py-3">
              <p class="truncate font-medium text-ink">{{ c.title }}</p>
              <p class="text-label text-muted">
                <span class="font-mono">{{ c.slug }}</span> · {{ t('admin.lessonCount', { n: c.lessonCount }) }}
                <NuxtLink v-if="can('lessons.manage')" :to="`/admin/lessons?course=${c.id}`" class="ml-1 font-semibold text-action-ink hover:underline">{{ t('admin.courses.manageLessons') }}</NuxtLink>
              </p>
            </td>
            <td class="px-5 py-3">
              <UiTag v-if="c.assignedUserCount" tone="orange"><Lock :size="11" :stroke-width="2" aria-hidden="true" />{{ t('admin.restrictedTo', { n: c.assignedUserCount }) }}</UiTag>
              <UiTag v-else><Globe :size="11" :stroke-width="2" aria-hidden="true" />{{ t('admin.openToAll') }}</UiTag>
            </td>
            <td class="px-5 py-3">
              <UiButton size="sm" :variant="c.published ? 'secondary' : 'primary'" :loading="busy === c.id" @click="togglePublished(c)">
                {{ c.published ? t('admin.unpublish') : t('admin.publish') }}
              </UiButton>
              <UiTag v-if="!c.published" class="ml-2">{{ t('admin.draft') }}</UiTag>
            </td>
            <td class="px-5 py-3">
              <div class="flex justify-end gap-2">
                <UiButton size="sm" icon :aria-label="t('admin.edit')" :title="t('admin.edit')" @click="openEdit(c)"><Pencil :size="14" :stroke-width="2" aria-hidden="true" /></UiButton>
                <UiButton size="sm" variant="danger" icon :aria-label="t('admin.delete')" :title="t('admin.delete')" :disabled="busy === c.id" @click="remove(c)"><Trash2 :size="14" :stroke-width="2" aria-hidden="true" /></UiButton>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
