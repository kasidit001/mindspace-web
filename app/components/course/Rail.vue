<script setup lang="ts">
import { ArrowLeft, ChevronRight, RefreshCw, Unplug } from '@lucide/vue'
import type { Course } from '~/types/course'

// The course being read: the tree of every lesson you can jump to, and a
// collapsible progress card pinned underneath, as in the reference.
const props = defineProps<{ course: Course | null }>()

const { status, error, refresh, pending } = useCourses()
const { completedIn } = useCourseTotals()
const { t, lang } = useLanguage()
const { courseTitle, tagLabel } = useCourseLabels()

const progressOpen = ref(false)
const done = computed(() => (props.course ? completedIn(props.course) : 0))
const total = computed(() => props.course?.lessons.length ?? 0)

// Per-section tallies for the progress list; one line when there are none.
const progress = useProgressStore()
const mounted = ref(false)
onMounted(() => { mounted.value = true })
const sections = computed(() => {
  const map = new Map<string, { title: string; done: number; total: number }>()
  for (const l of props.course?.lessons ?? []) {
    if (!l.sectionEn) continue
    const entry = map.get(l.sectionEn) ?? { title: pickLocalized(l.sectionEn, l.sectionTh, lang.value), done: 0, total: 0 }
    entry.total++
    if (mounted.value && progress.isCompleted(l.id)) entry.done++
    map.set(l.sectionEn, entry)
  }
  return [...map.values()]
})
</script>

<template>
  <div class="flex h-full min-h-0 flex-col">
    <template v-if="course">
      <NuxtLink to="/courses" class="mb-6 inline-flex items-center gap-2 self-start text-[12.5px] font-semibold text-muted hover:text-ink">
        <ArrowLeft :size="13" :stroke-width="2" aria-hidden="true" />
        {{ t('sidebar.backToCourses') }}
      </NuxtLink>

      <div class="flex items-center gap-3 border-b border-line pb-5 pr-1.5 text-[16px] font-bold">
        <UiFolder :tone="0" :size="24" />
        <h2 class="min-w-0 flex-1 truncate">{{ courseTitle(course.slug, course.title) }}</h2>
        <span class="shrink-0 text-[11px] font-semibold text-muted">{{ total }} {{ t(total === 1 ? 'common.lesson' : 'common.lessons') }}</span>
      </div>

      <div class="scrollbar-thin -mr-1.5 mb-5 mt-5 min-h-0 flex-1 overflow-y-auto pr-1.5">
        <CourseSidebarLessons :lessons="course.lessons" />
      </div>

      <div class="-ml-2.5 shrink-0 border-t border-line bg-paper-2 px-4">
        <button type="button" class="flex h-14 w-full items-center gap-2.5 text-left" :aria-expanded="progressOpen" @click="progressOpen = !progressOpen">
          <span class="text-[13.5px] font-bold uppercase tracking-[0.02em]">{{ t('shell.progress') }}</span>
          <span class="ml-auto text-[12.5px] font-bold tabular-nums">{{ done }} / {{ total }}</span>
          <ChevronRight :size="15" :stroke-width="2" class="shrink-0 text-muted transition-transform duration-300 ease-out" :class="progressOpen ? '-rotate-90' : 'rotate-90'" aria-hidden="true" />
        </button>
        <div class="grid transition-[grid-template-rows] duration-[340ms] ease-out" :class="progressOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'">
          <div class="min-h-0 overflow-hidden transition-opacity duration-200" :class="progressOpen ? 'opacity-100' : 'opacity-0'">
            <UiProgress class="mb-2.5" :value="done" :max="total" :label="courseTitle(course.slug, course.title)" />
            <ul class="pb-2.5">
              <li v-for="s in sections" :key="s.title" class="flex h-[27px] items-center text-[12.5px] font-medium">
                <span class="check mr-3" :class="{ 'check-on': s.done === s.total }" aria-hidden="true">
                  <svg v-if="s.done === s.total" viewBox="0 0 16 16" width="11" height="11"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
                </span>
                <span class="min-w-0 flex-1 truncate">{{ s.title }}</span>
                <span class="ml-auto pl-2 text-muted tabular-nums">{{ s.done }}/{{ s.total }}</span>
              </li>
              <li v-if="!sections.length" class="text-[12.5px] text-muted">{{ t('progress.lessonsCompleted', { done, total }) }}</li>
            </ul>
          </div>
        </div>
      </div>
    </template>

    <UiSkeleton v-else-if="status === 'pending'" class="py-3" :lines="6" />

    <UiState v-else-if="error" tone="error" :icon="Unplug" :title="t('sidebar.loadError')">
      <UiButton size="sm" :loading="pending" @click="refresh()">
        <RefreshCw v-if="!pending" :size="13" :stroke-width="2" aria-hidden="true" />
        {{ pending ? t('sidebar.reconnecting') : t('sidebar.reconnect') }}
      </UiButton>
    </UiState>
  </div>
</template>
