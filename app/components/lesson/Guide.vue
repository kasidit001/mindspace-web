<script setup lang="ts">
import { Sparkles } from '@lucide/vue'
import type { OutlineEntry } from '~/composables/useLessonOutline'
import type { LessonContentType, LessonSummary } from '~/types/course'

// The reference's right-hand "guide" card: where you are (lesson n / N, with
// a chip for what kind of lesson it is), what's on the page, the tutor, and
// Back / Next.
const props = defineProps<{
  index: number
  total: number
  contentType: LessonContentType
  outline: OutlineEntry[]
  activeId: string | null
  previous?: LessonSummary
  next?: LessonSummary
}>()
defineEmits<{ jump: [id: string] }>()

const { t } = useLanguage()
const tutorOpen = useChatDrawerOpen()

// Spelled out so Tailwind keeps each class name.
const CHAPTER: Record<LessonContentType, string> = {
  article: 'bg-note',
  video: 'bg-blue',
  advlab: 'bg-tutor',
  ctf: 'bg-problem'
}
const chapter = computed(() => CHAPTER[props.contentType])
</script>

<template>
  <section class="card flex flex-col bg-paper-2 px-4 pb-3 pt-[15px]">
    <div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
      <p class="eyebrow !text-[12.5px]">{{ t('lesson.lessonOf', { current: index + 1, total }) }}</p>
      <span class="chapter" :class="chapter">{{ t(`dashboard.contentType.${contentType}`) }}</span>
    </div>

    <h2 class="mb-2.5 mt-3.5 text-[19px] font-extrabold leading-tight" style="letter-spacing: -0.01em">{{ t('lesson.onThisPage') }}</h2>
    <LessonOutline v-if="outline.length > 1" :entries="outline" :active-id="activeId" @jump="$emit('jump', $event)" />

    <UiButton class="mt-3.5 !h-[34px] !text-[12px]" :class="{ '!bg-tutor': tutorOpen }" :aria-pressed="tutorOpen" @click="tutorOpen = !tutorOpen">
      <Sparkles :size="14" :stroke-width="2" aria-hidden="true" />
      {{ t('lesson.askTutor') }}
    </UiButton>

    <div class="mt-3.5"><LessonPager :previous="previous" :next="next" /></div>
    <p class="mt-2.5 flex items-center justify-center gap-[7px] text-[10.5px] text-muted-2 [@media(hover:none)]:hidden">
      <UiKbd class="!min-w-0 !px-1 !py-0 !text-[10px]">←</UiKbd><UiKbd class="!min-w-0 !px-1 !py-0 !text-[10px]">→</UiKbd>
      {{ t('lesson.keyHint') }}
    </p>
  </section>
</template>
