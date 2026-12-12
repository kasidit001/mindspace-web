<script setup lang="ts">
import { Check, X } from '@lucide/vue'
import type { LessonLab } from '~/types/course'

const props = defineProps<{ lab: LessonLab }>()
const emit = defineEmits<{ attempt: [pass: boolean] }>()
const { t } = useLanguage()

const selected = ref<number | null>(null)
const checked = ref(false)
const pass = computed(() => checked.value && selected.value === props.lab.answerIndex)
const letters = ['A', 'B', 'C', 'D', 'E', 'F']

function check() {
  if (selected.value === null || checked.value) return
  checked.value = true
  emit('attempt', selected.value === props.lab.answerIndex)
}
function retry() {
  selected.value = null
  checked.value = false
}
</script>

<template>
  <div class="space-y-5">
    <div role="radiogroup" :aria-label="lab.title" class="space-y-3">
      <button
        v-for="(option, i) in lab.options"
        :key="i"
        type="button"
        role="radio"
        :aria-checked="selected === i"
        :disabled="checked"
        class="flex w-full items-start gap-4 rounded-xl border px-4 py-4 text-left text-[14px] leading-relaxed transition-colors"
        :class="[
          checked && i === lab.answerIndex ? 'border-edge bg-done' : checked && selected === i ? 'border-edge bg-problem' : selected === i ? 'border-edge bg-action' : 'border-line bg-raised hover:border-edge'
        ]"
        @click="selected = i"
      >
        <span class="tile size-5 shrink-0 !rounded-md text-label font-bold">{{ letters[i] }}</span>
        <span class="min-w-0 break-words"><LabInline :text="option" /></span>
      </button>
    </div>

    <UiButton v-if="!checked" variant="primary" :disabled="selected === null" @click="check">
      <Check :size="14" :stroke-width="2" aria-hidden="true" />
      {{ t('lab.checkAnswer') }}
    </UiButton>

    <div v-else aria-live="polite" class="space-y-4">
      <p class="flex items-center gap-2 rounded-xl border border-edge px-4 py-3 text-ui font-bold" :class="pass ? 'bg-done' : 'bg-problem'">
        <component :is="pass ? Check : X" :size="14" :stroke-width="3" aria-hidden="true" />
        {{ pass ? t('lab.correct') : t('lab.notQuite') }}
      </p>
      <p v-if="lab.explanation" class="font-reading text-sm leading-relaxed text-ink-2"><LabInline :text="lab.explanation" /></p>
      <UiButton v-if="!pass" size="sm" @click="retry">{{ t('lab.tryAgain') }}</UiButton>
    </div>
  </div>
</template>
