<script setup lang="ts">
import { ArrowLeft, FlaskConical } from '@lucide/vue'
import type { AdminLesson, ContentType } from '~/types/admin'

definePageMeta({ layout: 'admin', middleware: 'admin', permission: 'lessons.manage' })

const api = useAdminApi()
const route = useRoute()
const { can } = useAuth()
const lessonId = Number(route.params.id)

const lesson = ref<AdminLesson | null>(null)
const form = reactive({ titleEn: '', titleTh: '', slug: '', contentType: 'article' as ContentType, sectionEn: '', sectionTh: '', contentEn: '', contentTh: '' })
const { loading, loadError, reload, fail, toast, t } = useAdminPage(async () => {
  lesson.value = await api.lesson(lessonId)
  fill(lesson.value)
})

function fill(l: AdminLesson) {
  Object.assign(form, {
    titleEn: l.titleEn,
    titleTh: l.titleTh ?? '',
    slug: l.slug,
    contentType: l.contentType,
    sectionEn: l.sectionEn ?? '',
    sectionTh: l.sectionTh ?? '',
    contentEn: l.contentEn,
    contentTh: l.contentTh ?? ''
  })
}

const saving = ref(false)
const dirty = computed(() => {
  const l = lesson.value
  return !!l && (
    form.titleEn !== l.titleEn || form.titleTh !== (l.titleTh ?? '') || form.slug !== l.slug || form.contentType !== l.contentType ||
    form.sectionEn !== (l.sectionEn ?? '') || form.sectionTh !== (l.sectionTh ?? '') ||
    form.contentEn !== l.contentEn || form.contentTh !== (l.contentTh ?? '')
  )
})

async function save() {
  if (!form.titleEn.trim() || saving.value) return
  saving.value = true
  try {
    lesson.value = await api.updateLesson(lessonId, {
      titleEn: form.titleEn.trim(),
      titleTh: form.titleTh.trim() || null,
      slug: form.slug.trim(),
      contentType: form.contentType,
      sectionEn: form.sectionEn.trim() || null,
      sectionTh: form.sectionTh.trim() || null,
      contentEn: form.contentEn,
      contentTh: form.contentTh
    })
    fill(lesson.value)
    toast.success(t('admin.lessons.saved', { title: lesson.value.titleEn }))
  } catch (err) {
    fail(err)
  } finally {
    saving.value = false
  }
}

// Leaving with unsaved edits asks first.
onBeforeRouteLeave(() => !dirty.value || window.confirm(t('admin.unsaved')))
</script>

<template>
  <div>
    <NuxtLink :to="`/admin/lessons${lesson ? `?course=${lesson.courseId}` : ''}`" class="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
      <ArrowLeft :size="14" :stroke-width="2" aria-hidden="true" />
      {{ t('admin.lessons.back') }}
    </NuxtLink>

    <p v-if="loadError" class="card mb-6 px-5 py-4 text-sm text-problem-ink" role="alert">
      {{ t('admin.loadError') }}
      <UiButton size="sm" class="ml-2" @click="reload()">{{ t('admin.retry') }}</UiButton>
    </p>
    <p v-else-if="loading" class="text-sm text-muted">{{ t('admin.loading') }}</p>

    <form v-else-if="lesson" novalidate @submit.prevent="save">
      <AdminPageHeader :title="lesson.titleEn" :subtitle="lesson.courseTitle">
        <UiButton v-if="can('labs.manage')" :to="`/admin/labs/${lesson.id}`">
          <FlaskConical :size="15" :stroke-width="2" aria-hidden="true" />
          {{ t('admin.lessons.editLabs', { n: lesson.labCount }) }}
        </UiButton>
        <UiButton type="submit" variant="primary" :loading="saving" :disabled="!dirty || !form.titleEn.trim()">{{ t('admin.save') }}</UiButton>
      </AdminPageHeader>

      <div class="card grid gap-4 p-5 sm:grid-cols-2">
        <UiField v-slot="{ id }" :label="t('admin.titleEn')">
          <input :id="id" v-model="form.titleEn" class="field" autocomplete="off" required>
        </UiField>
        <UiField v-slot="{ id }" :label="t('admin.titleTh')">
          <input :id="id" v-model="form.titleTh" class="field" autocomplete="off">
        </UiField>
        <UiField v-slot="{ id }" :label="t('admin.slug')">
          <input :id="id" v-model="form.slug" class="field font-mono" autocomplete="off" spellcheck="false">
        </UiField>
        <UiField v-slot="{ id }" :label="t('admin.contentType')">
          <select :id="id" v-model="form.contentType" class="field">
            <option v-for="c in ['article', 'video', 'advlab', 'ctf']" :key="c" :value="c">{{ t(`admin.type.${c}`) }}</option>
          </select>
        </UiField>
        <UiField v-slot="{ id }" :label="t('admin.sectionEn')">
          <input :id="id" v-model="form.sectionEn" class="field" autocomplete="off">
        </UiField>
        <UiField v-slot="{ id }" :label="t('admin.sectionTh')">
          <input :id="id" v-model="form.sectionTh" class="field" autocomplete="off">
        </UiField>
      </div>

      <div class="mt-4 grid gap-4 xl:grid-cols-2">
        <UiField v-slot="{ id, describedBy }" class="card p-5" :label="t('admin.contentEn')" :hint="t('admin.contentHint')">
          <textarea :id="id" v-model="form.contentEn" class="field min-h-[420px] font-mono text-[13px]" spellcheck="false" :aria-describedby="describedBy" />
        </UiField>
        <UiField v-slot="{ id }" class="card p-5" :label="t('admin.contentTh')">
          <textarea :id="id" v-model="form.contentTh" class="field min-h-[420px] font-mono text-[13px]" spellcheck="false" />
        </UiField>
      </div>
    </form>
  </div>
</template>
