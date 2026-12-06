<script setup lang="ts">
import { Check } from '@lucide/vue'

// "Mark as read", or the proof that you have. A lesson with a lab stays locked
// until its tests pass.
defineProps<{ done: boolean; allowed: boolean; block?: boolean }>()
defineEmits<{ complete: [] }>()
const { t } = useLanguage()
const noteId = useId()
</script>

<template>
  <div>
    <p
      v-if="done"
      class="tag tag-done !h-[38px] justify-center !rounded-lg !px-3.5 !text-[13px] !font-bold"
      :class="block ? 'flex w-full' : 'w-fit'"
    >
      <Check :size="15" :stroke-width="2.5" aria-hidden="true" />
      {{ t('lesson.markedAsRead') }}
    </p>
    <template v-else>
      <UiButton variant="primary" size="lg" :block="block" :disabled="!allowed" :aria-describedby="allowed ? undefined : noteId" class="!min-h-[38px] !text-[13px]" @click="$emit('complete')">
        <Check :size="15" :stroke-width="2.5" aria-hidden="true" />
        {{ t('lesson.markAsRead') }}
      </UiButton>
      <p v-if="!allowed" :id="noteId" class="mt-2 text-label text-muted">{{ t('lab.gateNotice') }}</p>
    </template>
  </div>
</template>
