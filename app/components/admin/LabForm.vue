<script setup lang="ts">
import type { LabDraft, LabKind } from '~/types/admin'

// One lab's fields. Only the fields its kind reads are shown. The list and JSON fields are
// edited as text (one option per line, expected rows as JSON) and converted on save.
const lab = defineModel<LabDraft>({ required: true })
const { t } = useLanguage()
const KINDS: LabKind[] = ['code', 'sql', 'quiz', 'predict']
const kind = computed(() => lab.value.kind ?? 'code')
const optionCount = computed(() => lab.value.optionsText.split('\n').filter((l) => l.trim()).length)
</script>

<template>
  <div class="grid gap-4 sm:grid-cols-2">
    <UiField v-slot="{ id }" :label="t('admin.labs.labId')">
      <input :id="id" v-model="lab.id" class="field font-mono" autocomplete="off" spellcheck="false">
    </UiField>
    <UiField v-slot="{ id }" :label="t('admin.labs.labTitle')">
      <input :id="id" v-model="lab.title" class="field" autocomplete="off">
    </UiField>
    <UiField v-slot="{ id }" :label="t('admin.labs.kind')">
      <select :id="id" v-model="lab.kind" class="field">
        <option v-for="k in KINDS" :key="k" :value="k">{{ t(`admin.labs.kinds.${k}`) }}</option>
      </select>
    </UiField>
    <UiField v-slot="{ id }" :label="t('admin.labs.level')">
      <select :id="id" v-model="lab.level" class="field">
        <option :value="undefined">—</option>
        <option v-for="l in ['beginner', 'intermediate', 'advanced']" :key="l" :value="l">{{ t(`admin.labs.levels.${l}`) }}</option>
      </select>
    </UiField>

    <UiField v-slot="{ id }" class="sm:col-span-2" :label="t('admin.labs.instructions')">
      <textarea :id="id" v-model="lab.instructions" class="field min-h-24" />
    </UiField>

    <template v-if="kind === 'code'">
      <UiField v-slot="{ id }" :label="t('admin.labs.starterCode')">
        <textarea :id="id" v-model="lab.starterCode" class="field min-h-40 font-mono text-[13px]" spellcheck="false" />
      </UiField>
      <UiField v-slot="{ id }" :label="t('admin.labs.testCode')">
        <textarea :id="id" v-model="lab.testCode" class="field min-h-40 font-mono text-[13px]" spellcheck="false" />
      </UiField>
      <UiField v-slot="{ id }" class="sm:col-span-2" :label="t('admin.labs.solution')">
        <textarea :id="id" v-model="lab.solution" class="field min-h-24 font-mono text-[13px]" spellcheck="false" />
      </UiField>
    </template>

    <template v-else-if="kind === 'sql'">
      <UiField v-slot="{ id }" :label="t('admin.labs.starterCode')">
        <textarea :id="id" v-model="lab.starterCode" class="field min-h-32 font-mono text-[13px]" spellcheck="false" />
      </UiField>
      <UiField v-slot="{ id }" :label="t('admin.labs.setupSql')">
        <textarea :id="id" v-model="lab.setupSql" class="field min-h-32 font-mono text-[13px]" spellcheck="false" />
      </UiField>
      <UiField v-slot="{ id, describedBy }" class="sm:col-span-2" :label="t('admin.labs.expected')" :hint="t('admin.labs.expectedHint')">
        <textarea :id="id" v-model="lab.expectedJson" class="field min-h-28 font-mono text-[13px]" spellcheck="false" :aria-describedby="describedBy" />
      </UiField>
      <label class="flex items-center gap-2 text-sm sm:col-span-2">
        <input v-model="lab.orderMatters" type="checkbox"> {{ t('admin.labs.orderMatters') }}
      </label>
    </template>

    <template v-else-if="kind === 'quiz'">
      <UiField v-slot="{ id, describedBy }" :label="t('admin.labs.options')" :hint="t('admin.labs.optionsHint')">
        <textarea :id="id" v-model="lab.optionsText" class="field min-h-28" :aria-describedby="describedBy" />
      </UiField>
      <UiField v-slot="{ id }" :label="t('admin.labs.answer')">
        <select :id="id" v-model.number="lab.answerIndex" class="field">
          <option v-for="n in optionCount" :key="n" :value="n - 1">{{ n }}</option>
        </select>
      </UiField>
    </template>

    <template v-else>
      <UiField v-slot="{ id }" :label="t('admin.labs.snippet')">
        <textarea :id="id" v-model="lab.snippet" class="field min-h-32 font-mono text-[13px]" spellcheck="false" />
      </UiField>
      <UiField v-slot="{ id, describedBy }" :label="t('admin.labs.expectedOutput')" :hint="t('admin.labs.expectedOutputHint')">
        <textarea :id="id" v-model="lab.expectedOutputText" class="field min-h-32 font-mono text-[13px]" spellcheck="false" :aria-describedby="describedBy" />
      </UiField>
    </template>

    <UiField v-slot="{ id }" :label="t('admin.labs.hint')">
      <textarea :id="id" :value="lab.hint ?? ''" class="field min-h-20" @input="lab.hint = ($event.target as HTMLTextAreaElement).value || null" />
    </UiField>
    <UiField v-slot="{ id }" :label="t('admin.labs.explanation')">
      <textarea :id="id" v-model="lab.explanation" class="field min-h-20" />
    </UiField>
  </div>
</template>
