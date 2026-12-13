<script setup lang="ts">
import { ArrowDown, ArrowLeft, ArrowUp, Plus, Trash2 } from '@lucide/vue'
import type { AdminLab, AdminLesson, LabDraft } from '~/types/admin'

definePageMeta({ layout: 'admin', middleware: 'admin', permission: 'labs.manage' })

const api = useAdminApi()
const route = useRoute()
const lessonId = Number(route.params.id)

const lesson = ref<AdminLesson | null>(null)
const drafts = ref<LabDraft[]>([])
const original = ref('')
const { loading, loadError, reload, fail, confirmDelete, toast, t } = useAdminPage(async () => {
  lesson.value = await api.lesson(lessonId)
  reset(lesson.value.labs)
})

function toDraft(lab: AdminLab): LabDraft {
  return {
    ...lab,
    kind: lab.kind ?? 'code',
    optionsText: (lab.options ?? []).join('\n'),
    expectedOutputText: (lab.expectedOutput ?? []).join('\n'),
    expectedJson: lab.expected ? JSON.stringify(lab.expected, null, 2) : ''
  }
}

function reset(labs: AdminLab[]) {
  drafts.value = labs.map(toDraft)
  original.value = JSON.stringify(drafts.value)
}

const dirty = computed(() => JSON.stringify(drafts.value) !== original.value)

/** The stored shape of a draft: text fields back into lists and JSON, empty extras dropped. */
function toLab(d: LabDraft): AdminLab {
  const { optionsText, expectedOutputText, expectedJson, ...lab } = d
  const kind = lab.kind ?? 'code'
  if (kind === 'quiz') lab.options = optionsText.split('\n').map((l) => l.trim()).filter(Boolean)
  if (kind === 'predict') lab.expectedOutput = expectedOutputText.split('\n')
  if (kind === 'sql') lab.expected = JSON.parse(expectedJson)
  return lab
}

function newLab(): LabDraft {
  const n = drafts.value.length + 1
  return toDraft({ id: `lab-${n}`, title: '', kind: 'code', instructions: '', starterCode: '', testCode: '', hint: null })
}

function add() {
  drafts.value = [...drafts.value, newLab()]
}

function remove(i: number) {
  if (!confirmDelete(t('admin.labs.confirmRemove', { title: drafts.value[i]!.title || drafts.value[i]!.id }))) return
  drafts.value = drafts.value.filter((_, j) => j !== i)
}

function move(i: number, by: -1 | 1) {
  const next = [...drafts.value]
  const j = i + by
  if (j < 0 || j >= next.length) return
  ;[next[i], next[j]] = [next[j]!, next[i]!]
  drafts.value = next
}

const saving = ref(false)

async function save() {
  if (saving.value) return
  let labs: AdminLab[]
  try {
    labs = drafts.value.map(toLab)
  } catch {
    toast.error(t('admin.labs.badJson'))
    return
  }
  saving.value = true
  try {
    lesson.value = await api.setLabs(lessonId, labs)
    reset(lesson.value.labs)
    toast.success(t('admin.labs.saved', { n: lesson.value.labs.length }))
  } catch (err) {
    fail(err)
  } finally {
    saving.value = false
  }
}

onBeforeRouteLeave(() => !dirty.value || window.confirm(t('admin.unsaved')))
</script>

<template>
  <div>
    <NuxtLink to="/admin/labs" class="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
      <ArrowLeft :size="14" :stroke-width="2" aria-hidden="true" />
      {{ t('admin.labs.back') }}
    </NuxtLink>

    <p v-if="loadError" class="card mb-6 px-5 py-4 text-sm text-problem-ink" role="alert">
      {{ t('admin.loadError') }}
      <UiButton size="sm" class="ml-2" @click="reload()">{{ t('admin.retry') }}</UiButton>
    </p>
    <p v-else-if="loading" class="text-sm text-muted">{{ t('admin.loading') }}</p>

    <template v-else-if="lesson">
      <AdminPageHeader :title="lesson.titleEn" :subtitle="t('admin.labs.editing', { course: lesson.courseTitle })">
        <UiButton @click="add"><Plus :size="15" :stroke-width="2" aria-hidden="true" />{{ t('admin.labs.add') }}</UiButton>
        <UiButton variant="primary" :loading="saving" :disabled="!dirty" @click="save">{{ t('admin.save') }}</UiButton>
      </AdminPageHeader>

      <p v-if="!drafts.length" class="card px-5 py-4 text-sm text-muted">{{ t('admin.labs.none') }}</p>

      <ol class="grid gap-4">
        <li v-for="(d, i) in drafts" :key="i" class="card p-5">
          <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 class="text-base font-bold">{{ i + 1 }}. {{ d.title || d.id }} <UiTag class="ml-1">{{ t(`admin.labs.kinds.${d.kind ?? 'code'}`) }}</UiTag></h2>
            <div class="flex gap-1.5">
              <UiButton size="sm" icon :disabled="i === 0" :aria-label="t('admin.moveUp')" @click="move(i, -1)"><ArrowUp :size="14" :stroke-width="2" aria-hidden="true" /></UiButton>
              <UiButton size="sm" icon :disabled="i === drafts.length - 1" :aria-label="t('admin.moveDown')" @click="move(i, 1)"><ArrowDown :size="14" :stroke-width="2" aria-hidden="true" /></UiButton>
              <UiButton size="sm" variant="danger" icon :aria-label="t('admin.delete')" @click="remove(i)"><Trash2 :size="14" :stroke-width="2" aria-hidden="true" /></UiButton>
            </div>
          </div>
          <AdminLabForm v-model="drafts[i]!" />
        </li>
      </ol>
    </template>
  </div>
</template>
