<script setup lang="ts">
import { Clock, RefreshCw, Search, SearchX, Unplug, X } from '@lucide/vue'
import type { Course } from '~/types/course'
import type { CourseCategory } from '~/utils/courseTech'
import type { CourseLevel } from '~/utils/courseLevel'

const { data: courses, status, error, refresh, pending } = useCourses()
const progress = useProgressStore()
const { t } = useLanguage()
const { courseTitle, tagLabel } = useCourseLabels()

// Avoid a hydration mismatch: progress is localStorage-backed and only
// known once mounted on the client.
const mounted = ref(false)
onMounted(() => {
  mounted.value = true
})

function firstLessonId(course: Course): string | null {
  return [...course.lessons].sort((a, b) => a.order - b.order)[0]?.id ?? null
}

function completedCount(course: Course): number {
  if (!mounted.value) return 0
  return course.lessons.filter((l) => progress.isCompleted(l.id)).length
}

function lessonCountLabel(course: Course): string {
  const total = course.lessons.length
  const done = completedCount(course)
  const noun = t(total === 1 ? 'common.lesson' : 'common.lessons')
  return done > 0 ? `${done}/${total} ${noun}` : `${total} ${noun}`
}

function progressPercent(course: Course): number {
  if (!course.lessons.length) return 0
  return Math.round((completedCount(course) / course.lessons.length) * 100)
}

const levelTone: Record<CourseLevel, 'done' | 'action' | 'tutor'> = {
  Beginner: 'done',
  Intermediate: 'action',
  Advanced: 'tutor'
}

const levelLabelKey: Record<CourseLevel, string> = {
  Beginner: 'courses.levelBeginner',
  Intermediate: 'courses.levelIntermediate',
  Advanced: 'courses.levelAdvanced'
}

const categoryLabelKey: Record<CourseCategory, string> = {
  languages: 'courses.categoryLanguages',
  frontend: 'courses.categoryFrontend',
  backend: 'courses.categoryBackend',
  databases: 'courses.categoryDatabases',
  devops: 'courses.categoryDevops',
  ai: 'courses.categoryAi'
}
const LEVEL_ORDER: CourseLevel[] = ['Beginner', 'Intermediate', 'Advanced']

const query = ref('')
const selectedCategory = ref<CourseCategory | 'all'>('all')
const selectedLevel = ref<CourseLevel | 'all'>('all')

// Only offer categories/levels that at least one course actually has, so a
// pill never leads to an empty list.
const categories = computed(() => {
  const present = new Set((courses.value ?? []).map((c) => getCourseCategory(c)))
  return CATEGORY_ORDER.filter((c) => present.has(c))
})
const levels = computed(() => {
  const present = new Set((courses.value ?? []).map((c) => getCourseLevel(c)))
  return LEVEL_ORDER.filter((l) => present.has(l))
})

const filteredCourses = computed(() => {
  const q = query.value.trim().toLowerCase()
  // Sorted so related courses sit together: category, then easiest first.
  const sorted = [...(courses.value ?? [])].sort((a, b) =>
    CATEGORY_ORDER.indexOf(getCourseCategory(a)) - CATEGORY_ORDER.indexOf(getCourseCategory(b))
    || LEVEL_ORDER.indexOf(getCourseLevel(a)) - LEVEL_ORDER.indexOf(getCourseLevel(b))
    || a.title.localeCompare(b.title)
  )
  return sorted.filter((course) => {
    if (selectedCategory.value !== 'all' && getCourseCategory(course) !== selectedCategory.value) return false
    if (selectedLevel.value !== 'all' && getCourseLevel(course) !== selectedLevel.value) return false
    if (!q) return true
    const tagNames = course.tags.map((tag) => `${tag.name} ${tagLabel(tag)}`).join(' ')
    const haystack = `${course.title} ${courseTitle(course.slug, course.title)} ${course.descriptionEn ?? ''} ${TECH_LABELS[getCourseTech(course)]} ${tagNames}`.toLowerCase()
    return haystack.includes(q)
  })
})

const hasActiveFilters = computed(() => query.value.trim() !== '' || selectedCategory.value !== 'all' || selectedLevel.value !== 'all')

function clearFilters() {
  query.value = ''
  selectedCategory.value = 'all'
  selectedLevel.value = 'all'
}

// Sum of the per-lesson reading estimates from the API (200 wpm, same as the
// lesson page) — an honest reading-time figure, not a claimed course length.
function durationLabel(course: Course): string {
  const total = course.lessons.reduce((sum, l) => sum + (l.readingMinutes ?? 1), 0)
  const hours = Math.floor(total / 60)
  const minutes = total % 60
  if (hours === 0) return t('courses.duration', { minutes })
  if (minutes === 0) return t('courses.durationHoursOnly', { hours })
  return t('courses.durationHours', { hours, minutes })
}
</script>

<template>
  <div class="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-10">
    <section class="sheet p-5 sm:p-8">
      <p class="text-label font-bold uppercase tracking-wider text-muted">{{ t('courses.title') }}</p>
      <h1 class="mt-2 text-balance text-title font-extrabold">{{ t('courses.title') }}</h1>
      <p class="mt-2 max-w-2xl text-ui text-muted">{{ t('courses.subtitle') }}</p>

      <div v-if="courses?.length" class="mt-6 space-y-4">
        <div class="relative">
          <Search :size="16" :stroke-width="2" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            v-model="query"
            type="search"
            :placeholder="t('courses.searchPlaceholder')"
            :aria-label="t('courses.searchLabel')"
            class="field !pl-9"
          >
        </div>

        <div class="flex flex-wrap items-center gap-x-6 gap-y-3">
          <div class="flex flex-wrap items-center gap-2" role="group" :aria-label="t('courses.categoryLabel')">
            <button type="button" class="nav-tab" :class="{ 'nav-tab-active': selectedCategory === 'all' }" :aria-pressed="selectedCategory === 'all'" @click="selectedCategory = 'all'">
              {{ t('courses.all') }}
            </button>
            <button
              v-for="category in categories"
              :key="category"
              type="button"
              class="nav-tab"
              :class="{ 'nav-tab-active': selectedCategory === category }"
              :aria-pressed="selectedCategory === category"
              @click="selectedCategory = category"
            >
              {{ t(categoryLabelKey[category]) }}
            </button>
          </div>

          <div class="flex flex-wrap items-center gap-2" role="group" :aria-label="t('courses.levelLabel')">
            <span class="text-label font-bold uppercase tracking-wider text-muted">{{ t('courses.levelLabel') }}</span>
            <button type="button" class="nav-tab" :class="{ 'nav-tab-active': selectedLevel === 'all' }" :aria-pressed="selectedLevel === 'all'" @click="selectedLevel = 'all'">
              {{ t('courses.all') }}
            </button>
            <button
              v-for="level in levels"
              :key="level"
              type="button"
              class="nav-tab"
              :class="{ 'nav-tab-active': selectedLevel === level }"
              :aria-pressed="selectedLevel === level"
              @click="selectedLevel = level"
            >
              {{ t(levelLabelKey[level]) }}
            </button>
          </div>
        </div>

        <div class="flex items-center gap-3 text-ui text-muted" aria-live="polite">
          <span>{{ t('courses.resultCount', { count: filteredCourses.length, total: courses.length }) }}</span>
          <UiButton v-if="hasActiveFilters" variant="quiet" size="sm" @click="clearFilters">
            <X :size="14" :stroke-width="2" aria-hidden="true" />
            {{ t('courses.clearFilters') }}
          </UiButton>
        </div>
      </div>
    </section>

    <div v-if="status === 'pending'" class="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
      <div v-for="i in 3" :key="i" class="sheet space-y-3 p-5">
        <div class="skeleton size-11" />
        <div class="skeleton h-4 w-2/3" />
        <div class="skeleton h-3 w-1/3" />
      </div>
    </div>

    <UiState v-else-if="error" tone="error" :icon="Unplug" :title="t('courses.cantReach')" :body="t('courses.loadError')">
      <UiButton variant="primary" :disabled="pending" @click="refresh()">
        <RefreshCw :size="14" :stroke-width="2" aria-hidden="true" />
        {{ pending ? t('sidebar.reconnecting') : t('sidebar.reconnect') }}
      </UiButton>
    </UiState>

    <div v-else-if="filteredCourses.length" class="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <NuxtLink
        v-for="course in filteredCourses"
        :key="course.id"
        :to="firstLessonId(course) ? `/courses/${firstLessonId(course)}` : '/courses'"
        class="sheet flex flex-col p-5 transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-edge hover:shadow-pop"
        :class="{ 'pointer-events-none opacity-60': !firstLessonId(course) }"
      >
        <div class="flex items-start justify-between gap-2">
          <TechLogo :tech="getCourseTech(course)" :size="44" />
          <UiTag :tone="levelTone[getCourseLevel(course)]">{{ t(levelLabelKey[getCourseLevel(course)]) }}</UiTag>
        </div>
        <h2 class="mt-4 font-bold leading-snug">{{ courseTitle(course.slug, course.title) }}</h2>
        <ul v-if="course.tags.length" class="mt-2 flex flex-wrap gap-1.5">
          <li v-for="tag in course.tags" :key="tag.id" class="rounded-full border border-line bg-raised px-2 py-0.5 text-label text-muted">
            {{ tagLabel(tag) }}
          </li>
        </ul>
        <p class="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-label text-muted">
          <span>{{ lessonCountLabel(course) }}</span>
          <span class="inline-flex items-center gap-1">
            <Clock :size="13" :stroke-width="2" aria-hidden="true" />
            {{ durationLabel(course) }}
          </span>
        </p>
        <div class="mt-4 flex items-center gap-2.5">
          <UiProgress class="flex-1" :value="progressPercent(course)" :label="courseTitle(course.slug, course.title)" />
          <span v-if="mounted && progressPercent(course) > 0" class="text-label font-bold tabular-nums">{{ progressPercent(course) }}%</span>
        </div>
      </NuxtLink>
    </div>

    <UiState v-else-if="courses?.length" :icon="SearchX" :title="t('courses.noMatches')" :body="t('courses.noMatchesBody')">
      <UiButton @click="clearFilters">{{ t('courses.clearFilters') }}</UiButton>
    </UiState>

    <p v-else class="mt-10 text-ui text-muted">{{ t('courses.noCourses') }}</p>
  </div>
</template>
