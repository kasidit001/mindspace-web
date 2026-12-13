<script setup lang="ts">
definePageMeta({ layout: 'app' })

// The learner's personal "Home" — everything on it is computed from real
// data (useCourses() + the localStorage-backed progress store already used
// by layouts/course.vue and courses/index.vue), not mocked. There's no
// multi-user/"other students" data source anywhere in this app yet
// (progress isn't even server-side — see stores/progress.ts), so this
// intentionally shows the current learner's own progress rather than
// fabricating a roster of students to satisfy a "class of students" look.
//
// Framed as a welcoming Home rather than a data-dense Dashboard: a 2-column
// layout — left is the main focus ("Continue learning" plus a browsable,
// invitational course grid), right is compact gamification widgets (streak,
// points, overall progress) — no raw 4-box stat grid, no sortable table.
import { ArrowRight, BookOpenCheck, ChevronRight, Compass, Dumbbell, Waypoints, Flame, GraduationCap, Medal, PartyPopper, Rocket, Sparkles, Sprout, Trophy, Zap } from '@lucide/vue'
import type { Course, LessonContentType } from '~/types/course'
import { pickLocalized } from '~/utils/localizedLesson'
import { getBadgeDefinition, getBadges, type BadgeMetric } from '~/utils/badges'
import { getCourseTech, type TechId } from '~/utils/courseTech'
import { CONTENT_TYPE_ICONS } from '~/utils/contentType'
import type { RoadmapNode } from '~/components/LearningPathRoadmap.vue'

const { data: courses, status } = useCourses()
const progress = useProgressStore()
const { user } = useAuth()
const { t, lang } = useLanguage()
const { courseTitle, tagLabel } = useCourseLabels()

// Same hydration-safety pattern as layouts/course.vue and courses/index.vue:
// progress is localStorage-only, unknown to the server, so checkmarks/
// percentages/streak must wait for the client mount to avoid a hydration
// mismatch.
const mounted = ref(false)
onMounted(() => { mounted.value = true })

const nextTiles = computed(() => [
  { to: '/practice', eyebrow: t('shell.practice'), label: t('dashboard.tilePractice'), icon: Dumbbell, tone: 'bg-orange text-orange-ink' },
  { to: '/courses', eyebrow: t('shell.courses'), label: t('dashboard.tileCourses'), icon: BookOpenCheck, tone: 'bg-done text-done-ink' },
  { to: '/map', eyebrow: t('shell.map'), label: t('dashboard.tileMap'), icon: Waypoints, tone: 'bg-tutor text-tutor-ink' }
])

const levelIcon = { Beginner: Sprout, Intermediate: Zap, Advanced: Rocket } as const
const levelBadgeClass = {
  Beginner: 'bg-success-50 text-success-700 dark:bg-success-400/10 dark:text-success-400',
  Intermediate: 'bg-accent-50 text-accent-700 dark:bg-accent-400/10 dark:text-accent-400',
  Advanced: 'bg-ai-50 text-ai-700 dark:bg-ai-400/10 dark:text-ai-400'
} as const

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

/** First lesson the learner hasn't finished yet, or the first lesson if
 * none are done, or the last one if the course is fully complete. */
function nextLessonId(course: Course): number | null {
  const lessons = sortedLessons(course)
  const next = lessons.find((l) => !mounted.value || !progress.isCompleted(l.id))
  return (next ?? lessons[0])?.id ?? null
}

function actionLabel(course: Course): string {
  const done = completedCount(course)
  if (done === 0) return t('dashboard.start')
  if (done === course.lessons.length) return t('dashboard.review')
  return t('dashboard.continue')
}

/** Most recent completion timestamp among a course's lessons, or 0 if none —
 * used only to rank which in-progress course to feature, never displayed. */
function lastAccessedAt(course: Course): number {
  if (!mounted.value) return 0
  const timestamps = course.lessons
    .map((l) => progress.completed[l.id])
    .filter(Boolean)
    .map((iso) => new Date(iso!).getTime())
    .filter((n) => !Number.isNaN(n))
  return timestamps.length ? Math.max(...timestamps) : 0
}

const totalLessons = computed(() => (courses.value ?? []).reduce((n, c) => n + c.lessons.length, 0))
const completedLessons = computed(() => {
  if (!mounted.value) return 0
  return (courses.value ?? []).reduce((n, c) => n + completedCount(c), 0)
})
const overallPercent = computed(() =>
  totalLessons.value ? Math.round((completedLessons.value / totalLessons.value) * 100) : 0
)
const streakDays = computed(() => (mounted.value ? progress.streakDays : 0))
const coursesCompleted = computed(() => {
  if (!mounted.value) return 0
  return (courses.value ?? []).filter((c) => c.lessons.length > 0 && completedCount(c) === c.lessons.length).length
})

// There's no backend "points"/XP concept (or multi-user leaderboard data) to
// pull from — this is a disclosed, deterministic score derived from real
// completed-lesson counts (minus real Code Lab hints revealed, see
// HINT_POINT_COST in ~/stores/progress.ts), not a fabricated number, so it
// can't drift from what the learner actually did.
const POINTS_PER_LESSON = 10
const totalPoints = computed(() => {
  if (!mounted.value) return 0
  return Math.max(0, completedLessons.value * POINTS_PER_LESSON - progress.hintsUsedCount * HINT_POINT_COST)
})

// Mirrors mindspace-api's getDashboard.usecase.ts BADGE_CATALOG — see
// app/utils/badges.ts for why this stays client-side/threshold-based rather
// than fabricating an exams/badges data model. Titles/descriptions/hints are
// localized (see the `badges` and `dashboard.badgeHint*` locale keys) rather
// than hardcoded in the util, so this stays bilingual like the rest of the app.
const badgeIds = computed(() => getBadges({
  lessonsCompleted: completedLessons.value,
  streakDays: streakDays.value,
  coursesCompleted: coursesCompleted.value
}))

function badgeCurrentValue(metric: BadgeMetric): number {
  if (metric === 'streakDays') return streakDays.value
  if (metric === 'coursesCompleted') return coursesCompleted.value
  return completedLessons.value
}

function badgeHint(id: string): string {
  const def = getBadgeDefinition(id)
  if (!def) return ''
  if (def.metric === 'streakDays') return t('dashboard.badgeHintStreak', { days: def.threshold })
  const remaining = Math.max(def.threshold - badgeCurrentValue(def.metric), 1)
  const noun = def.metric === 'coursesCompleted'
    ? t(remaining === 1 ? 'common.course' : 'common.courses')
    : t(remaining === 1 ? 'common.lesson' : 'common.lessons')
  return t('dashboard.badgeHintCount', { count: remaining, noun })
}

const recentBadge = computed(() => {
  const id = badgeIds.value.recentBadgeId
  if (!id) return null
  return { id, title: t(`badges.${id}.title`), description: t(`badges.${id}.description`) }
})
const nextBadge = computed(() => {
  const id = badgeIds.value.nextBadgeId
  if (!id) return null
  return { id, title: t(`badges.${id}.title`), hint: badgeHint(id) }
})

const BADGE_ICONS: Record<string, typeof Sparkles> = {
  'first-lesson': Sparkles,
  'getting-started': BookOpenCheck,
  'three-day-streak': Flame,
  'dedicated-learner': Medal,
  'course-champion': Trophy,
  'week-streak': Zap
}

function continueLessonContentType(course: Course): LessonContentType {
  const lesson = sortedLessons(course).find((l) => l.id === nextLessonId(course))
  return lesson?.contentType ?? 'article'
}

/** The single course to feature in the "Continue learning" hero: the
 * in-progress course studied most recently, or — if nothing's in progress
 * yet — the first course not yet started, so there's always an inviting
 * next step rather than an empty box. */
const continueCourse = computed<Course | null>(() => {
  if (!mounted.value) return null
  const list = courses.value ?? []
  const inProgress = list.filter((c) => {
    const done = completedCount(c)
    return c.lessons.length > 0 && done > 0 && done < c.lessons.length
  })
  if (inProgress.length) {
    return [...inProgress].sort((a, b) => lastAccessedAt(b) - lastAccessedAt(a))[0] ?? null
  }
  return list.find((c) => c.lessons.length > 0 && completedCount(c) === 0) ?? null
})

const allCaughtUp = computed(() =>
  mounted.value &&
  (courses.value?.length ?? 0) > 0 &&
  !continueCourse.value &&
  (courses.value ?? []).every((c) => completedCount(c) === c.lessons.length)
)

function continueLessonTitle(course: Course): string {
  const lesson = sortedLessons(course).find((l) => l.id === nextLessonId(course))
  return lesson ? pickLocalized(lesson.titleEn, lesson.titleTh, lang.value) : ''
}

function continueLessonPosition(course: Course): number {
  const lessons = sortedLessons(course)
  const idx = lessons.findIndex((l) => l.id === nextLessonId(course))
  return idx === -1 ? lessons.length : idx + 1
}

/** The mini "Learning Path" widget: previous (completed), current, and next
 * lesson from the featured Continue Learning course — all real lesson rows,
 * never a fabricated "CTF"/"lab" node with nothing behind it. If finishing
 * the current lesson would cross the next real badge's threshold, the
 * upcoming node becomes that badge instead of the next lesson — a genuine
 * "one step from X" milestone (~/utils/badges), not an invented exam. */
const pathNodes = computed<RoadmapNode[]>(() => {
  const course = continueCourse.value
  if (!course) return []

  const lessons = sortedLessons(course)
  const currentId = nextLessonId(course)
  const currentIdx = lessons.findIndex((l) => l.id === currentId)
  if (currentIdx === -1) return []

  const nodes: RoadmapNode[] = []

  const prevLesson = lessons[currentIdx - 1]
  if (prevLesson) {
    nodes.push({
      id: String(prevLesson.id),
      kind: 'lesson',
      title: pickLocalized(prevLesson.titleEn, prevLesson.titleTh, lang.value),
      contentType: prevLesson.contentType,
      state: 'completed',
      to: `/courses/${prevLesson.id}`
    })
  }

  const currentLesson = lessons[currentIdx]!
  nodes.push({
    id: String(currentLesson.id),
    kind: 'lesson',
    title: pickLocalized(currentLesson.titleEn, currentLesson.titleTh, lang.value),
    caption: t('dashboard.pathCurrentCaption'),
    contentType: currentLesson.contentType,
    state: 'current',
    to: `/courses/${currentLesson.id}`
  })

  const nextBadgeDef = nextBadge.value ? getBadgeDefinition(nextBadge.value.id) : undefined
  const wouldEarnBadge = nextBadgeDef?.metric === 'lessonsCompleted' && nextBadgeDef.threshold === completedLessons.value + 1

  if (wouldEarnBadge && nextBadge.value) {
    nodes.push({
      id: `badge-${nextBadge.value.id}`,
      kind: 'badge',
      title: nextBadge.value.title,
      caption: t('dashboard.pathBadgeCaption'),
      state: 'locked'
    })
  } else {
    const nextLesson = lessons[currentIdx + 1]
    if (nextLesson) {
      nodes.push({
        id: String(nextLesson.id),
        kind: 'lesson',
        title: pickLocalized(nextLesson.titleEn, nextLesson.titleTh, lang.value),
        contentType: nextLesson.contentType,
        state: 'locked'
      })
    }
  }

  return nodes
})

/** Not-started courses surface first — the clearest invitation to explore —
 * then in-progress, then fully completed ones last. Within the not-started
 * group specifically, diversifies across distinct detected techs before
 * repeating one, so three not-started TypeScript courses don't crowd out
 * Docker/React/Go — mirrors mindspace-api's getDashboard.usecase.ts
 * buildRecommendations exactly (both real, disclosed heuristics, not a
 * fabricated personalization signal). */
const exploreCourses = computed(() => {
  const list = courses.value ?? []
  const notStarted = list.filter((c) => completedCount(c) === 0)
  const inProgress = list.filter((c) => {
    const done = completedCount(c)
    return done > 0 && done < c.lessons.length
  })
  const completed = list.filter((c) => c.lessons.length > 0 && completedCount(c) === c.lessons.length)

  const seenTech = new Set<TechId>()
  const firstOfEachTech: Course[] = []
  const remainder: Course[] = []
  for (const course of notStarted) {
    const tech = getCourseTech(course)
    if (seenTech.has(tech)) {
      remainder.push(course)
    } else {
      seenTech.add(tech)
      firstOfEachTech.push(course)
    }
  }

  return [...firstOfEachTech, ...remainder, ...inProgress, ...completed]
})
</script>

<template>
  <div class="page">
    <!-- Signed-out state: progress lives in this browser regardless of
         login, but the personalized summary is gated behind an account
         like the rest of the app's per-user surfaces. -->
    <div v-if="!user" class="flex min-h-[70vh] flex-col items-center justify-center text-center">
      <span class="flex size-12 items-center justify-center rounded-full bg-action text-action-ink">
        <GraduationCap :size="22" :stroke-width="1.75" />
      </span>
      <h1 class="mt-4 text-xl font-bold tracking-tight">{{ t('dashboard.loginPromptTitle') }}</h1>
      <p class="mt-2 max-w-sm text-sm text-muted">{{ t('dashboard.loginPromptBody') }}</p>
      <NuxtLink to="/login" class="btn btn-primary btn-md mt-6">
        {{ t('auth.logIn') }}
      </NuxtLink>
    </div>

    <template v-else>
      <ShellTodayTabs class="mb-6" />
      <header>
        <h1 class="h-page">
          {{ t('dashboard.title', { name: user.name.split(' ')[0] ?? user.name }) }}
        </h1>
        <p class="t-lede mt-1">{{ t('dashboard.subtitle') }}</p>
      </header>

      <!-- 2-column layout: left is the main focus (what to do right now, plus
           a browsable course grid), right is compact "gamification" widgets
           (streak, points, overall progress) — not one flat stat grid. -->
      <div class="mt-6 grid grid-cols-12 gap-6">
        <div class="col-span-12 lg:col-span-8">
          <!-- Continue learning: a deliberately dark, contrasting card (not
               the site's usual light .card) so it reads as THE thing to do,
               regardless of the page's own light/dark theme. -->
          <div v-if="status === 'pending'" class="animate-pulse sheet p-6 sm:p-8">
            <div class="h-4 w-1/3 rounded-md bg-line-soft" />
            <div class="mt-4 h-6 w-2/3 rounded-md bg-line-soft" />
            <div class="mt-3 h-2 w-full rounded-full bg-line-soft" />
          </div>

          <NuxtLink
            v-else-if="continueCourse"
            :to="`/courses/${nextLessonId(continueCourse)}`"
            class="card group flex flex-col gap-4 p-6 transition-colors hover:border-line-strong sm:flex-row sm:items-center"
          >
            <TechLogo :tech="getCourseTech(continueCourse)" :size="64" class="!rounded-full" />
            <div class="min-w-0 flex-1">
              <p class="cc-eyebrow">{{ t('dashboard.continueLearning') }}</p>
              <h2 class="mt-0.5 truncate text-[20px] font-extrabold leading-tight tracking-tight">{{ courseTitle(continueCourse.slug, continueCourse.title) }}</h2>
              <p class="mt-1 flex items-center gap-1.5 text-muted">
                <component
                  :is="CONTENT_TYPE_ICONS[continueLessonContentType(continueCourse)]"
                  :size="14"
                  :stroke-width="2"
                  class="shrink-0"
                  :aria-label="t(`dashboard.contentType.${continueLessonContentType(continueCourse)}`)"
                />
                <span class="min-w-0 truncate">
                  {{ t('dashboard.lessonPosition', { current: continueLessonPosition(continueCourse), total: continueCourse.lessons.length }) }}
                  &mdash; {{ continueLessonTitle(continueCourse) }}
                </span>
              </p>
              <div class="mt-3 flex items-center gap-3">
                <UiProgress class="max-w-xs flex-1" :value="progressPercent(continueCourse)" :label="continueCourse.title" />
                <span class="shrink-0 text-label font-bold tabular-nums text-muted">{{ progressPercent(continueCourse) }}%</span>
              </div>
            </div>
            <span class="btn btn-primary btn-md shrink-0 self-start sm:self-center">
              {{ actionLabel(continueCourse) }}
              <ArrowRight :size="14" :stroke-width="2" class="transition-transform duration-200 group-hover:translate-x-0.5" />
            </span>
          </NuxtLink>



          <div v-else-if="allCaughtUp" class="flex flex-col items-center sheet p-6 text-center sm:p-8">
            <span class="flex size-11 items-center justify-center rounded-full bg-done text-done-ink">
              <PartyPopper :size="20" :stroke-width="1.75" />
            </span>
            <h2 class="mt-3 text-lg font-bold tracking-tight">{{ t('dashboard.allCaughtUpTitle') }}</h2>
            <p class="mt-1.5 max-w-sm text-sm text-muted">{{ t('dashboard.allCaughtUpBody') }}</p>
          </div>

          <div v-else class="flex flex-col items-center sheet p-6 text-center sm:p-8">
            <span class="flex size-11 items-center justify-center rounded-full bg-action/15 text-action-ink">
              <Compass :size="20" :stroke-width="1.75" />
            </span>
            <h2 class="mt-3 text-lg font-bold tracking-tight">{{ t('dashboard.emptyStateTitle') }}</h2>
            <p class="mt-1.5 max-w-sm text-sm text-muted">{{ t('dashboard.emptyStateBody') }}</p>
            <NuxtLink to="/courses" class="btn btn-primary btn-md mt-5">
              {{ t('dashboard.browseCourses') }}
            </NuxtLink>
          </div>

          <!-- Next steps: three small tiles under the resume card. -->
          <div class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <NuxtLink v-for="tile in nextTiles" :key="tile.to" :to="tile.to" class="card flex items-center gap-3 p-4 transition-colors hover:border-line-strong hover:bg-raised">
              <span class="grid size-11 shrink-0 place-items-center rounded-full" :class="tile.tone"><component :is="tile.icon" :size="18" :stroke-width="2" aria-hidden="true" /></span>
              <span class="min-w-0 flex-1">
                <span class="cc-eyebrow block">{{ tile.eyebrow }}</span>
                <span class="block truncate text-[15px] font-extrabold text-ink">{{ tile.label }}</span>
              </span>
              <ChevronRight :size="16" :stroke-width="2" class="shrink-0 text-muted" aria-hidden="true" />
            </NuxtLink>
          </div>

          <!-- Learning path: a mini node-flow roadmap (previous/current/next),
               same visual language as the full Skill Map — real lesson data
               only, plus a real badge-threshold node when finishing the next
               lesson would actually earn one. -->
          <div v-if="pathNodes.length" class="card mt-6 p-6">
            <div class="flex items-baseline justify-between gap-4">
              <div>
                <h2 class="h-section !text-[15px]">{{ t('dashboard.pathHeading') }}</h2>
                <p class="mt-1 text-sm text-muted">
                  {{ t('dashboard.pathSubtitle', { course: continueCourse!.title }) }}
                </p>
              </div>
              <NuxtLink to="/map" class="hidden shrink-0 items-center gap-1 text-sm font-semibold text-action-ink hover:underline sm:inline-flex">
                {{ t('dashboard.pathViewFull') }}
                <ArrowRight :size="14" :stroke-width="2" />
              </NuxtLink>
            </div>
            <LearningPathRoadmap class="mt-5" :nodes="pathNodes" />
          </div>

          <!-- Explore: a browsable, invitational course grid — not-started
               courses lead, so this reads as "here's what to try next", not a
               re-listing of the same stats in the right column. -->
          <section class="mt-8">
            <div class="flex items-baseline justify-between gap-4">
              <div>
                <h2 class="h-section">{{ t('dashboard.exploreHeading') }}</h2>
                <p class="mt-1 text-sm text-muted">{{ t('dashboard.exploreSubtitle') }}</p>
              </div>
              <NuxtLink to="/courses" class="hidden shrink-0 items-center gap-1 text-sm font-semibold text-action-ink hover:underline sm:inline-flex">
                {{ t('dashboard.browseCourses') }}
                <ArrowRight :size="14" :stroke-width="2" />
              </NuxtLink>
            </div>

            <div v-if="status === 'pending'" class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div v-for="i in 2" :key="i" class="card animate-pulse p-5">
                <div class="h-4 w-2/3 rounded-md bg-line-soft" />
                <div class="mt-3 h-2 w-full rounded-full bg-line-soft" />
              </div>
            </div>

            <div v-else class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <UiCourseCard
                v-for="course in exploreCourses"
                :key="course.id"
                :to="`/course/${course.slug}`"
                :tech="getCourseTech(course)"
                :title="courseTitle(course.slug, course.title)"
                :level="t(`courses.level${getCourseLevel(course)}`)"
                :level-rank="({ Beginner: 1, Intermediate: 2, Advanced: 3 } as const)[getCourseLevel(course)]"
                :description="lang === 'th' && course.descriptionTh ? course.descriptionTh : (course.descriptionEn ?? undefined)"
                :eyebrow="t('courses.eyebrow')"
                :lessons="`${course.lessons.length} ${t(course.lessons.length === 1 ? 'common.lesson' : 'common.lessons')}`"
                :percent="progressPercent(course)"
                :action-label="actionLabel(course)"
                :continue-label="actionLabel(course)"
              />

              <p v-if="!courses?.length" class="text-sm text-muted">{{ t('courses.noCourses') }}</p>
            </div>
          </section>
        </div>

        <!-- Right column: clean white widget cards for at-a-glance stats. -->
        <div class="col-span-12 flex flex-col gap-6 lg:col-span-4">
          <div class="card p-5">
            <h2 class="h-section !text-[15px]">{{ t('dashboard.myActivity') }}</h2>
            <div class="mt-4 flex items-center justify-between gap-4">
              <div class="flex min-w-0 flex-col items-start gap-2">
                <span class="flex size-12 shrink-0 items-center justify-center rounded-full bg-action text-base font-bold text-ink">
                  {{ user.name.charAt(0).toUpperCase() }}
                </span>
                <p class="max-w-[6.5rem] truncate font-semibold text-ink">{{ user.name }}</p>
              </div>

              <div class="flex flex-col gap-4">
                <div>
                  <p class="text-xs text-muted">{{ t('dashboard.dailyStreak') }}</p>
                  <div class="mt-1 flex items-center gap-1.5">
                    <span
                      class="flex size-6 items-center justify-center rounded-full"
                      :class="streakDays > 0 ? 'bg-note text-note-ink ' : 'bg-line-soft text-muted '"
                    >
                      <Flame :size="13" :stroke-width="1.9" />
                    </span>
                    <span class="text-lg font-bold tracking-tight">{{ streakDays }}</span>
                  </div>
                </div>
                <div>
                  <p class="text-xs text-muted">{{ t('dashboard.totalPoints') }}</p>
                  <p class="mt-1 text-lg font-bold tracking-tight">{{ totalPoints }}<span class="text-xs font-medium text-muted"> XP</span></p>
                </div>
              </div>
            </div>

            <!-- Badges: the most recently earned one in full color, and the
                 next one as a grayed-out silhouette with a hint on how to
                 unlock it — both are just thresholds on real stats above
                 (see ~/utils/badges), never a fabricated achievement. -->
            <div class="mt-5 flex items-start gap-4 border-t border-line pt-5">
              <div v-if="recentBadge" class="flex min-w-0 flex-1 items-center gap-2.5" :title="recentBadge.description">
                <span class="flex size-9 shrink-0 items-center justify-center rounded-full bg-action text-ink">
                  <component :is="BADGE_ICONS[recentBadge.id]" :size="16" :stroke-width="1.9" />
                </span>
                <div class="min-w-0">
                  <p class="text-[10px] font-semibold uppercase tracking-wide text-muted">{{ t('dashboard.latestBadge') }}</p>
                  <p class="truncate text-xs font-semibold text-ink">{{ recentBadge.title }}</p>
                </div>
              </div>
              <p v-else class="flex-1 text-xs text-muted">{{ t('dashboard.noBadgeYet') }}</p>

              <div v-if="nextBadge" class="flex min-w-0 flex-1 items-center gap-2.5" :title="nextBadge.hint">
                <span class="flex size-9 shrink-0 items-center justify-center rounded-full bg-line-soft text-muted opacity-70">
                  <component :is="BADGE_ICONS[nextBadge.id]" :size="16" :stroke-width="1.9" />
                </span>
                <div class="min-w-0">
                  <p class="text-[10px] font-semibold uppercase tracking-wide text-muted">{{ t('dashboard.nextBadge') }}</p>
                  <p class="truncate text-xs font-semibold text-muted">{{ nextBadge.title }}</p>
                  <p class="truncate text-[10px] text-muted">{{ nextBadge.hint }}</p>
                </div>
              </div>
              <p v-else class="flex-1 text-xs text-muted">{{ t('dashboard.allBadgesEarned') }}</p>
            </div>
          </div>

          <div class="card p-5">
            <h2 class="h-section !text-[15px]">{{ t('dashboard.yourProgress') }}</h2>
            <p class="mt-3 text-2xl font-bold tracking-tight">
              {{ completedLessons }}<span class="text-sm font-normal text-muted">/{{ totalLessons }}</span>
            </p>
            <p class="mt-0.5 text-xs text-muted">{{ t('dashboard.statLessonsCompleted') }}</p>
            <div class="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-line-soft">
              <div class="h-full rounded-full bg-action transition-all duration-500" :style="{ width: `${overallPercent}%` }" />
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

