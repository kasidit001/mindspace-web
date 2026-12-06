<script setup lang="ts">
import { ArrowLeft, ArrowRight } from '@lucide/vue'
import type { LessonSummary } from '~/types/course'

// Back, and a Next that says where it goes — the reference's guide buttons.
defineProps<{ previous?: LessonSummary; next?: LessonSummary }>()
const { t, lang } = useLanguage()
const titleOf = (lesson: LessonSummary) => pickLocalized(lesson.titleEn, lesson.titleTh, lang.value)
</script>

<template>
  <div class="flex gap-2.5">
    <UiButton :to="previous ? `/courses/${previous.id}` : undefined" :disabled="!previous" :aria-label="previous ? `${t('lesson.previous')}: ${titleOf(previous)}` : t('lesson.previous')" class="!h-[38px] !px-3.5 !text-[13px]">
      <ArrowLeft :size="15" :stroke-width="2" aria-hidden="true" />
      {{ t('lesson.backShort') }}
    </UiButton>
    <UiButton variant="primary" :to="next ? `/courses/${next.id}` : undefined" :disabled="!next" class="!h-[38px] min-w-0 flex-1 !justify-between !pl-4 !pr-3.5 !text-[13px]">
      <span class="line-clamp-2 min-w-0 text-left leading-[1.15] [text-wrap:balance]">{{ next ? `${t('lesson.nextShort')}: ${titleOf(next)}` : t('lesson.lastLesson') }}</span>
      <ArrowRight :size="15" :stroke-width="2" class="shrink-0" aria-hidden="true" />
    </UiButton>
  </div>
</template>
