<script setup lang="ts">
import type { LessonSummary } from '~/types/course'

// "In this course": the reference's timeline. A rail with one numbered dot per
// lesson, the finished stretch inked in, the current dot raised and green.
// Under it the phone gets a fixed Back/Next bar, and ← → turn the page.
const props = defineProps<{ lessons: LessonSummary[]; currentId: string }>()
const { isDone } = useCourseTotals()
const { t, lang } = useLanguage()

const count = computed(() => props.lessons.length)
const index = computed(() => props.lessons.findIndex((l) => l.id === props.currentId))
const previous = computed(() => (index.value > 0 ? props.lessons[index.value - 1] : undefined))
const next = computed(() => (index.value >= 0 ? props.lessons[index.value + 1] : undefined))
const titleOf = (lesson: LessonSummary) => pickLocalized(lesson.titleEn, lesson.titleTh, lang.value)
// With many lessons only the current one keeps its label.
const tight = computed(() => count.value > 9)
const fill = computed(() => (count.value > 1 && index.value > 0 ? `${(index.value / (count.value - 1)) * 100}%` : '0%'))

const track = ref<HTMLElement | null>(null)
// Keep the current lesson in view in a long course, without moving the page.
function centerCurrent() {
  const el = track.value
  const node = el?.querySelector<HTMLElement>('[aria-current="page"]')
  if (!el || !node) return
  el.scrollLeft += node.getBoundingClientRect().left - el.getBoundingClientRect().left - (el.clientWidth - node.offsetWidth) / 2
}
watch(() => [props.currentId, props.lessons.length], () => nextTick(centerCurrent))
let resize: ResizeObserver | null = null
onMounted(() => {
  resize = new ResizeObserver(centerCurrent)
  if (track.value) resize.observe(track.value)
})
onBeforeUnmount(() => resize?.disconnect())

// ← and → turn the page, but only when nothing else could want the key: no
// field, button or scrollable code block focused, and no dialog open.
function onKeydown(event: KeyboardEvent) {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  const focused = document.activeElement
  if (focused && focused !== document.body && focused.id !== 'main-content') return
  if (document.querySelector('dialog[open]')) return
  const target = event.key === 'ArrowLeft' ? previous.value : event.key === 'ArrowRight' ? next.value : undefined
  if (target) navigateTo(`/courses/${target.id}`)
}
onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <section class="card mt-3 px-3.5 py-2.5" :aria-label="t('lesson.courseThread')">
    <div class="flex items-baseline justify-between gap-3">
      <h2 class="eyebrow !text-[13px]">{{ t('lesson.inThisCourse') }}</h2>
      <p class="text-[11.5px] font-semibold text-muted">{{ t('lesson.lessonOf', { current: index + 1, total: count }) }}</p>
    </div>

    <template v-if="tight">
    <ol class="mt-2.5 flex flex-wrap gap-x-2.5 gap-y-2.5">
      <li v-for="(lesson, i) in lessons" :key="lesson.id">
        <NuxtLink
          :to="`/courses/${lesson.id}`"
          class="block"
          :aria-current="lesson.id === currentId ? 'page' : undefined"
          :aria-label="`${i + 1}. ${titleOf(lesson)}${isDone(lesson.id) ? ` (${t('sidebar.completed')})` : ''}`"
          :title="titleOf(lesson)"
        >
          <span class="thread-stop" :class="lesson.id === currentId ? 'thread-stop-current' : isDone(lesson.id) ? '!bg-done' : ''">{{ i + 1 }}</span>
        </NuxtLink>
      </li>
    </ol>
    <p v-if="index >= 0" class="mt-2 text-[12px] font-bold text-ink">{{ titleOf(lessons[index]!) }}</p>
    </template>

    <div v-else ref="track" class="scrollbar-thin -mx-1 mt-1.5 overflow-x-auto px-1 pb-1">
      <div class="relative" :style="{ minWidth: `${count * 46}px` }">
        <div class="absolute top-[13px] h-[1.3px] bg-line-strong" :style="{ left: `${50 / count}%`, right: `${50 / count}%` }" aria-hidden="true">
          <span class="absolute inset-y-[-1px] left-0 bg-ink transition-[width] duration-700 ease-[cubic-bezier(.65,0,.35,1)]" :style="{ width: fill }" />
        </div>
        <ol class="relative grid" :style="{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }">
          <li v-for="(lesson, i) in lessons" :key="lesson.id">
            <NuxtLink
              :to="`/courses/${lesson.id}`"
              class="flex w-full flex-col items-center px-0.5"
              :aria-current="lesson.id === currentId ? 'page' : undefined"
              :aria-label="`${i + 1}. ${titleOf(lesson)}${isDone(lesson.id) ? ` (${t('sidebar.completed')})` : ''}`"
              :title="titleOf(lesson)"
            >
              <span class="thread-stop" :class="lesson.id === currentId ? 'thread-stop-current' : isDone(lesson.id) ? '!bg-done' : ''">{{ i + 1 }}</span>
              <span
                class="mt-[5px] min-h-[2.6em] text-center text-[11.5px] leading-[1.3]"
                :class="[
                  lesson.id === currentId ? 'font-bold text-ink' : isDone(lesson.id) ? 'text-ink-2' : 'text-muted',
                  tight && lesson.id !== currentId ? 'invisible whitespace-nowrap' : 'line-clamp-2'
                ]"
                aria-hidden="true"
              >{{ titleOf(lesson) }}</span>
            </NuxtLink>
          </li>
        </ol>
      </div>
    </div>
  </section>

  <!-- Phones: the reference pins Back/Next to the bottom edge. -->
  <nav class="fixed inset-x-0 bottom-0 z-30 border-t border-line-strong bg-paper px-3 pb-[calc(10px+env(safe-area-inset-bottom))] pt-2.5 shadow-[0_-10px_24px_-18px_var(--shade)] tab:hidden" :aria-label="t('lesson.courseThread')">
    <div class="mx-auto max-w-[640px]"><LessonPager :previous="previous" :next="next" /></div>
  </nav>
</template>
