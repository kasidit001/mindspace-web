<script setup lang="ts">
definePageMeta({ layout: 'app' })

// "My Courses" — only courses the learner has actually started or finished,
// most-recently-touched first. Distinct from /courses (the full, unfiltered
// catalog) and /dashboard (a single featured "continue learning" course) —
// this is the complete list of what's actually on the learner's plate.
import { ArrowRight, BookOpen, Rocket, Sprout, Zap } from '@lucide/vue'
import type { Course } from '~/types/course'

const { data: courses, status } = useCourses()
const progress = useProgressStore()
const { user } = useAuth()
const { t } = useLanguage()
const { courseTitle, tagLabel } = useCourseLabels()

// Same hydration-safety pattern as dashboard.vue/courses/index.vue: progress
// is localStorage-only, unknown to the server until mounted on the client.
const mounted = ref(false)
onMounted(() => { mounted.value = true })

const levelIcon = { Beginner: Sprout, Intermediate: Zap, Advanced: Rocket } as const
const levelTone = { Beginner: 'done', Intermediate: 'action', Advanced: 'tutor' } as const

function sortedLessons(course: Course) {
  return [...course.lessons].sort((a, b) => a.order - b.order)
}

function completedCount(course: Course): number {
  if (!mounted.value) return 0
  return course.lessons.filter((l) => progress.isCompleted(l.id)).length
}

function progressPercent(course: Course): number {
  if (!course.lessons.length) return 0
  return Math.round((completedCount(course) / course.lessons.length) * 100)
}

function nextLessonId(course: Course): string | null {
  const lessons = sortedLessons(course)
  const next = lessons.find((l) => !mounted.value || !progress.isCompleted(l.id))
  return (next ?? lessons[0])?.id ?? null
}

function actionLabel(course: Course): string {
  const done = completedCount(course)
  if (done === course.lessons.length) return t('dashboard.review')
  return t('dashboard.continue')
}

function lastAccessedAt(course: Course): number {
  if (!mounted.value) return 0
  const timestamps = course.lessons
    .map((l) => progress.completed[l.id])
    .filter(Boolean)
    .map((iso) => new Date(iso!).getTime())
    .filter((n) => !Number.isNaN(n))
  return timestamps.length ? Math.max(...timestamps) : 0
}

/** Only courses with at least one completed lesson, most recently touched first. */
const myCourses = computed(() => {
  if (!mounted.value) return []
  return (courses.value ?? [])
    .filter((c) => completedCount(c) > 0)
    .sort((a, b) => lastAccessedAt(b) - lastAccessedAt(a))
})
</script>

<template>
  <div class="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-10">
    <UiState v-if="!user" class="min-h-[60vh] justify-center" :icon="BookOpen" :title="t('dashboard.loginPromptTitle')" :body="t('dashboard.loginPromptBody')">
      <UiButton variant="primary" to="/login">{{ t('auth.logIn') }}</UiButton>
    </UiState>

    <template v-else>
      <ShellTodayTabs class="mb-5" />
      <header class="sheet p-5 sm:p-8">
        <h1 class="text-title font-extrabold">{{ t('myCourses.title') }}</h1>
        <p class="mt-2 text-ui text-muted">{{ t('myCourses.subtitle') }}</p>
      </header>

      <div v-if="status === 'pending' || !mounted" class="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
        <div v-for="i in 3" :key="i" class="sheet space-y-3 p-5">
          <div class="skeleton h-4 w-2/3" />
          <div class="skeleton h-2 w-full" />
        </div>
      </div>

      <UiState v-else-if="!myCourses.length" class="sheet mt-5" :icon="BookOpen" :title="t('myCourses.emptyTitle')" :body="t('myCourses.emptyBody')">
        <UiButton variant="primary" to="/courses">{{ t('dashboard.browseCourses') }}</UiButton>
      </UiState>

      <div v-else class="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <NuxtLink
          v-for="course in myCourses"
          :key="course.id"
          :to="nextLessonId(course) ? `/courses/${nextLessonId(course)}` : '/courses'"
          class="sheet flex flex-col p-5 transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-edge hover:shadow-pop"
        >
          <div class="flex items-center justify-between gap-2">
            <UiTag :tone="levelTone[getCourseLevel(course)]">
              <component :is="levelIcon[getCourseLevel(course)]" :size="12" :stroke-width="2" aria-hidden="true" />
              {{ getCourseLevel(course) }}
            </UiTag>
            <span class="text-label font-bold tabular-nums text-muted">{{ progressPercent(course) }}%</span>
          </div>
          <h3 class="mt-3 font-bold leading-snug">{{ courseTitle(course.slug, course.title) }}</h3>
          <p class="mt-1 text-label text-muted">
            {{ t('progress.lessonsCompleted', { done: completedCount(course), total: course.lessons.length }) }}
          </p>
          <UiProgress class="mt-3" :value="progressPercent(course)" :label="courseTitle(course.slug, course.title)" />
          <span class="mt-3 inline-flex items-center gap-1 text-ui font-bold">
            {{ actionLabel(course) }}
            <ArrowRight :size="14" :stroke-width="2" aria-hidden="true" />
          </span>
        </NuxtLink>
      </div>
    </template>
  </div>
</template>
