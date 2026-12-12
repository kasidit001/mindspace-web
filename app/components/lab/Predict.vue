<script setup lang="ts">
import { Check, Eye, X } from '@lucide/vue'
import type { LessonLab } from '~/types/course'

const props = defineProps<{ lab: LessonLab }>()
const emit = defineEmits<{ attempt: [pass: boolean] }>()
const { t } = useLanguage()

const answer = ref('')
const checked = ref(false)
const expected = computed(() => props.lab.expectedOutput ?? [])
const given = computed(() => answer.value.split('\n').map((l) => l.trim()).filter(Boolean))
const pass = computed(() => checked.value && JSON.stringify(given.value) === JSON.stringify(expected.value))

function check() {
  if (checked.value) return
  checked.value = true
  emit('attempt', JSON.stringify(given.value) === JSON.stringify(expected.value))
}
function retry() {
  checked.value = false
}
</script>

<template>
  <div class="space-y-5">
    <pre class="scrollbar-thin overflow-auto rounded-xl border border-edge bg-raised p-5 font-mono text-ui leading-7" tabindex="0"><code>{{ lab.snippet }}</code></pre>

    <label class="block">
      <span class="mb-2.5 block text-label font-bold text-muted">{{ t('lab.predictLabel') }}</span>
      <textarea
        v-model="answer"
        :disabled="checked && pass"
        rows="5"
        spellcheck="false"
        autocapitalize="off"
        autocomplete="off"
        class="field scrollbar-thin w-full font-mono"
        :placeholder="t('lab.predictPlaceholder')"
      />
    </label>

    <UiButton v-if="!checked" variant="primary" :disabled="!given.length" @click="check">
      <Check :size="14" :stroke-width="2" aria-hidden="true" />
      {{ t('lab.checkAnswer') }}
    </UiButton>

    <div v-else aria-live="polite" class="space-y-4">
      <p class="flex items-center gap-2 rounded-xl border border-edge px-4 py-3 text-ui font-bold" :class="pass ? 'bg-done' : 'bg-problem'">
        <component :is="pass ? Check : X" :size="14" :stroke-width="3" aria-hidden="true" />
        {{ pass ? t('lab.correct') : t('lab.notQuite') }}
      </p>
      <div class="rounded-xl border border-line bg-raised p-5">
        <p class="mb-2.5 flex items-center gap-1.5 text-label font-bold text-muted"><Eye :size="12" :stroke-width="2" aria-hidden="true" />{{ t('lab.realOutput') }}</p>
        <pre class="font-mono text-ui leading-6"><code>{{ expected.join('\n') }}</code></pre>
      </div>
      <p v-if="lab.explanation" class="font-reading text-sm leading-relaxed text-ink-2"><LabInline :text="lab.explanation" /></p>
      <UiButton v-if="!pass" size="sm" @click="retry">{{ t('lab.tryAgain') }}</UiButton>
    </div>
  </div>
</template>
