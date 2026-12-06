<script setup lang="ts">
import { ArrowRight, Bot, Check, Code2, Command, Rocket, Sprout, Zap } from '@lucide/vue'
import { TECH_LABELS, type TechId } from '~/utils/courseTech'

// The public entry point; it sits in the same frame as the rest of the app.
//
// "Constructor" redesign: a dark-mode-first, developer-focused SaaS
// dashboard aesthetic (reference: Spline.one's "Constructor UI System") —
// compact bento-grid metric cards, micro badges, a simple real-data
// sparkline, Electric Indigo as the one loud accent. Replaces "Dossier"'s
// editorial benchmark-card/HUD-telemetry treatment with an actual
// dashboard-preview panel built from this catalog's own real numbers.
const { data: courses } = useCourses()
const { t } = useLanguage()

const levelIcon = {
  Beginner: Sprout,
  Intermediate: Zap,
  Advanced: Rocket
} as const

const levels = ['All', 'Beginner', 'Intermediate', 'Advanced'] as const
type LevelFilter = (typeof levels)[number]

const levelLabelKey: Record<LevelFilter, string> = {
  All: 'landing.filterAll',
  Beginner: 'landing.filterBeginner',
  Intermediate: 'landing.filterIntermediate',
  Advanced: 'landing.filterAdvanced'
}

const selectedLevel = ref<LevelFilter>('All')

const filteredCourses = computed(() => {
  const list = courses.value ?? []
  return selectedLevel.value === 'All' ? list : list.filter((course) => getCourseLevel(course) === selectedLevel.value)
})

function firstLessonId(course: { lessons: { id: string; order: number }[] }): string | null {
  return [...course.lessons].sort((a, b) => a.order - b.order)[0]?.id ?? null
}

// Computed (not a plain array) so titles/bodies re-translate when the
// language switches.
const features = computed(() => [
  { icon: Bot, title: t('features.aiTutor.title'), body: t('features.aiTutor.body') },
  { icon: Code2, title: t('features.highlightedCode.title'), body: t('features.highlightedCode.body') },
  { icon: Check, title: t('features.progress.title'), body: t('features.progress.body') },
  { icon: Command, title: t('features.search.title'), body: t('features.search.body') }
])

const ecosystem: TechId[] = ['ts', 'js', 'python', 'node', 'go', 'docker', 'react', 'vue', 'nuxt', 'claude']

// "How it works" stepper — a step counter and a real, documented endpoint
// shown bare (no IDE chrome), cycling automatically. Built from this API's
// own real routes (see CLAUDE.md), not invented API shapes.
interface MethodStep { title: string; method: string; path: string; body?: string }
const methodSteps: MethodStep[] = [
  { title: 'Ask anything, get a grounded answer.', method: 'POST', path: '/api/chat/ask', body: '{ "question": "...", "stream": true }' },
  { title: 'Every answer cites its source.', method: 'SSE', path: 'event: done', body: 'data: { "citations": ["..."] }' },
  { title: 'Progress checks itself off.', method: 'POST', path: '/api/lessons/:id/complete' },
  { title: '⌘K finds it in under a second.', method: 'GET', path: '/api/search?q=...' }
]
const activeStep = ref(0)
let stepTimer: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  if (prefersReducedMotion()) return
  stepTimer = setInterval(() => {
    activeStep.value = (activeStep.value + 1) % methodSteps.length
  }, 3400)
})
onBeforeUnmount(() => {
  if (stepTimer) clearInterval(stepTimer)
})

// Real shiki syntax highlighting for every step, via the same `<MDC>`
// rendering path lesson content already uses (see courses/[lessonId].vue) —
// a markdown fence string in, real tokenized `<ProsePre>` output out. All 4
// are computed up front (not just the active one) and all 4 stay mounted
// in the template via v-show — switching steps only toggles visibility.
const stepCodeMds = computed(() =>
  methodSteps.map((step) => {
    const lines = [`${step.method} ${step.path}`, ...(step.body ? [step.body] : [])]
    return '```bash\n' + lines.join('\n') + '\n```'
  })
)

// Dashboard-preview numbers — all real, from this catalog. No invented
// metrics, no fabricated trend lines.
const { target: statsTarget, isInView: statsInView } = useInView()
const totalCourses = computed(() => courses.value?.length ?? 0)
const totalLessons = computed(() => (courses.value ?? []).reduce((sum, c) => sum + c.lessons.length, 0))
const totalTech = computed(() => ecosystem.length)

const levelCounts = computed(() => {
  const list = courses.value ?? []
  const counts = { Beginner: 0, Intermediate: 0, Advanced: 0 } as Record<ReturnType<typeof getCourseLevel>, number>
  for (const c of list) counts[getCourseLevel(c)]++
  const max = Math.max(counts.Beginner, counts.Intermediate, counts.Advanced) || 1
  return (['Beginner', 'Intermediate', 'Advanced'] as const).map((level) => ({
    level,
    count: counts[level],
    pct: Math.max(8, Math.round((counts[level] / max) * 100))
  }))
})

// Top 5 courses by lesson count, real data — doubles as the sparkline
// series (a line chart needs an order, so "deepest first" is it) and the
// course-depth bento card's bar-chart rows.
const topCoursesByLessons = computed(() => {
  const list = [...(courses.value ?? [])].sort((a, b) => b.lessons.length - a.lessons.length).slice(0, 5)
  const max = list[0]?.lessons.length || 1
  return list.map((c) => ({ title: c.title, count: c.lessons.length, pct: Math.max(8, Math.round((c.lessons.length / max) * 100)) }))
})

// Sparkline polyline points for the hero's "Lesson Depth" bento card —
// viewBox 0 0 100 32, left-to-right, real lesson counts (not a fabricated
// time series — there's no history to chart, so this reads as a
// ranked-depth trend line instead of a literal over-time metric).
const sparklinePoints = computed(() => {
  const rows = topCoursesByLessons.value
  if (rows.length < 2) return ''
  return rows
    .map((row, i) => {
      const x = (i / (rows.length - 1)) * 100
      const y = 30 - (row.pct / 100) * 26
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
})
</script>

<template>
  <div class="min-h-app bg-paper text-ink">
    <!-- Hero — light-first, same card language as the rest of the app
         (dashboard.vue/course.vue): headline + CTAs on the left, a real
         bento-grid dashboard-preview panel on the right instead of an
         illustration — this catalog's own numbers, rendered as metric
         cards, a real-data sparkline, micro badges. -->
    <section class="px-6 pt-8 sm:pt-12">
      <div class="reveal sheet relative mx-auto max-w-6xl overflow-hidden px-6 py-14 sm:px-10 sm:py-16" style="--delay: 0s">
        <div class="relative z-10 grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-8">
          <div class="text-center lg:text-left">
            <span class="tag tag-neutral">
              <span class="size-1.5 shrink-0 rounded-full bg-action" />
              {{ t('landing.badgeVerb') }} <span class="text-muted">{{ t('landing.badgeTerm') }}</span>
            </span>
            <h1 class="text-balance mt-5 text-[2.25rem] font-extrabold leading-[1.1] sm:text-5xl lg:text-[2.6rem] [letter-spacing:-0.025em]">
              {{ t('landing.heroTitle') }} <span class="term">for humans.</span>
            </h1>
            <p class="mx-auto mt-5 max-w-[30rem] text-balance text-base leading-relaxed text-muted lg:mx-0">
              {{ t('landing.heroBody') }}
            </p>

            <div class="mt-7 flex flex-col items-center gap-4 sm:flex-row sm:justify-center lg:justify-start">
              <NuxtLink to="/courses" class="btn btn-primary btn-md w-full  sm:w-auto">
                {{ t('landing.startLearningFree') }}
              </NuxtLink>
              <NuxtLink
                to="/courses"
                class="group inline-flex items-center gap-1.5 text-sm font-semibold text-ink-2 transition-colors hover:text-ink"
              >
                {{ t('landing.exploreCourses') }}
                <ArrowRight :size="14" :stroke-width="2" class="transition-transform group-hover:translate-x-1" />
              </NuxtLink>
            </div>
          </div>

          <!-- Bento-grid dashboard preview: two compact metric cards, one
               wide "lesson depth" sparkline card — same `.card` surface as
               every other card in the app, just smaller padding. -->
          <div class="grid grid-cols-2 gap-3">
            <div class="card p-4">
              <div class="flex items-center justify-between">
                <span class="text-xs text-muted">Courses</span>
                <span class="tag tag-action">Live</span>
              </div>
              <p class="mt-2.5 text-3xl font-bold tracking-tight">{{ totalCourses }}</p>
            </div>
            <div class="card p-4">
              <div class="flex items-center justify-between">
                <span class="text-xs text-muted">Lessons</span>
                <span class="tag tag-action">{{ totalTech }} stacks</span>
              </div>
              <p class="mt-2.5 text-3xl font-bold tracking-tight">{{ totalLessons }}</p>
            </div>

            <div class="card col-span-2 p-4">
              <div class="flex items-center justify-between">
                <span class="text-xs text-muted">Lesson depth, top 5 courses</span>
                <span class="tag tag-action">{{ topCoursesByLessons[0]?.count ?? 0 }} max</span>
              </div>
              <svg viewBox="0 0 100 32" class="mt-3 h-10 w-full overflow-visible" preserveAspectRatio="none">
                <polyline
                  :points="sparklinePoints"
                  fill="none"
                  class="stroke-ink"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  vector-effect="non-scaling-stroke"
                />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Ecosystem — a compact row of micro badges (logo + label), not a
         big-icon chip row: matches the spec's data-dense badge language. -->
    <section class="mx-auto max-w-4xl px-6 pb-10 pt-10 sm:pt-14">
      <p class="text-center text-[11px] font-medium uppercase tracking-[0.15em] text-muted">
        {{ t('landing.ecosystemLabel') }}
      </p>
      <ul class="mt-6 flex flex-wrap items-center justify-center gap-2">
        <li
          v-for="tech in ecosystem"
          :key="tech"
          class="tag tag-neutral"
        >
          <TechLogo :tech="tech" :size="14" />
          {{ TECH_LABELS[tech] }}
        </li>
      </ul>
    </section>

    <!-- How it works — a card: a step counter, one confident claim, and a
         real endpoint shown bare, cycling automatically. -->
    <section class="px-6 pb-10 sm:pb-14">
      <div class="sheet relative mx-auto max-w-2xl px-6 py-12 text-center sm:px-10">
        <p class="font-mono text-xs font-medium tracking-[0.1em] text-action-ink">
          {{ String(activeStep + 1).padStart(2, '0') }} / {{ String(methodSteps.length).padStart(2, '0') }}
        </p>
        <div v-for="(step, i) in methodSteps" v-show="i === activeStep" :key="step.title">
          <h2 class="mt-4 text-xl font-bold tracking-tight sm:text-2xl">
            {{ step.title }}
          </h2>
          <div class="mt-6 text-left text-sm ">
            <MDC :value="stepCodeMds[i]!" tag="div" />
          </div>
        </div>
        <div class="mt-7 flex items-center justify-center gap-2">
          <button
            v-for="(step, i) in methodSteps"
            :key="step.title"
            type="button"
            class="h-2.5 rounded-full border border-ink-2 transition-all"
            :class="i === activeStep ? 'w-7 bg-action' : 'w-2.5 bg-raised'"
            :aria-label="`Step ${i + 1}: ${step.title}`"
            @click="activeStep = i"
          />
        </div>
      </div>
    </section>

    <!-- Course grid — a level-filter pill bar over a real, filterable
         course grid. Micro badges throughout. -->
    <section v-if="courses?.length" class="relative mx-auto max-w-6xl px-6 pb-20 pt-6">
      <div class="mb-6 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <h2 class="text-2xl font-bold tracking-tight sm:text-3xl">{{ t('landing.startWithACourse') }}</h2>
        <NuxtLink to="/courses" class="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-action-ink hover:underline">
          {{ t('landing.viewAll') }}
          <ArrowRight :size="14" :stroke-width="1.75" />
        </NuxtLink>
      </div>

      <div class="mb-7 flex flex-wrap gap-2" role="group" :aria-label="t('landing.filterLabel')">
        <button
          v-for="level in levels"
          :key="level"
          type="button"
          class="nav-tab" :class="{ 'nav-tab-active': selectedLevel === level }"
          :aria-pressed="selectedLevel === level"
          @click="selectedLevel = level"
        >
          {{ t(levelLabelKey[level]) }}
        </button>
      </div>

      <div v-if="filteredCourses.length" class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <NuxtLink
          v-for="course in filteredCourses"
          :key="course.id"
          :to="firstLessonId(course) ? `/courses/${firstLessonId(course)}` : '/courses'"
          class="sheet group flex flex-col gap-4 p-5 transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-edge hover:shadow-pop"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="tag tag-action">
              <component :is="levelIcon[getCourseLevel(course)]" :size="12" :stroke-width="2" />
              {{ t(levelLabelKey[getCourseLevel(course)]) }}
            </span>
            <span class="font-mono text-xs text-muted">
              {{ course.lessons.length }} {{ t(course.lessons.length === 1 ? 'common.lesson' : 'common.lessons') }}
            </span>
          </div>

          <div>
            <h3 class="text-lg font-bold tracking-tight">{{ course.title }}</h3>
            <p v-if="course.descriptionEn" class="mt-1.5 line-clamp-2 text-sm text-muted">
              {{ course.descriptionEn }}
            </p>
          </div>

          <span class="mt-auto inline-flex items-center gap-1 text-sm font-semibold text-action-ink">
            {{ t('landing.tryItYourself') }}
            <ArrowRight :size="14" :stroke-width="1.75" class="transition-transform group-hover:translate-x-0.5" />
          </span>
        </NuxtLink>
      </div>
      <p v-else class="sheet border-dashed p-10 text-center text-sm text-muted">
        {{ t('landing.noLevelMatches') }}
      </p>
    </section>

    <!-- Dashboard section — a bento-grid metric dashboard: four cards (2
         metrics + a level-breakdown bar card), all built from real catalog
         data, same `.card` surface as everywhere else. -->
    <section ref="statsTarget" class="relative w-full border-y border-line bg-paper-2 px-6 py-14 sm:py-16">
      <div class="relative mx-auto max-w-6xl">
        <h2 class="mb-8 text-center text-2xl font-bold tracking-tight sm:text-3xl">{{ t('landing.whyMindspace') }}</h2>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div class="card p-5">
            <div class="flex items-center justify-between">
              <span class="text-xs text-muted">Courses</span>
              <span class="tag tag-action">Live</span>
            </div>
            <p class="mt-3 text-4xl font-extrabold tracking-tight">{{ totalCourses }}</p>
            <p class="mt-1 text-xs text-muted">Beginner → Advanced</p>
          </div>

          <div class="card p-5">
            <div class="flex items-center justify-between">
              <span class="text-xs text-muted">Lessons</span>
              <span class="tag tag-action">Depth</span>
            </div>
            <p class="mt-3 text-4xl font-extrabold tracking-tight">{{ totalLessons }}</p>
            <p class="mt-1 text-xs text-muted">Across the catalog</p>
          </div>

          <div class="card p-5 lg:col-span-2">
            <p class="text-xs text-muted">By level</p>
            <div class="mt-3 space-y-2">
              <div v-for="row in levelCounts" :key="row.level" class="flex items-center gap-3 text-sm">
                <span class="w-20 shrink-0 text-xs font-medium text-muted">{{ row.level }}</span>
                <span class="relative h-2.5 flex-1 overflow-hidden rounded-full border border-bar-edge bg-[rgb(var(--bar-bg))]">
                  <span
                    class="absolute inset-y-0 left-0 rounded-full bg-action transition-[width] duration-700"
                    :style="{ width: (statsInView ? row.pct : 0) + '%' }"
                  />
                </span>
                <span class="w-6 shrink-0 text-right font-mono text-xs text-muted">{{ row.count }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Feature grid — four compact bento cards instead of long-form
         editorial rows, matching the spec's "organized metric cards" vibe. -->
    <section class="relative mx-auto max-w-5xl px-6 py-16 sm:py-20">
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <article v-for="feature in features" :key="feature.title" class="card p-6">
          <span class="tile size-9 bg-action text-ink">
            <component :is="feature.icon" :size="18" :stroke-width="1.75" />
          </span>
          <h3 class="mt-4 text-lg font-bold tracking-tight">{{ feature.title }}</h3>
          <p class="mt-1.5 text-sm leading-relaxed text-muted">{{ feature.body }}</p>
        </article>
      </div>
    </section>

    <!-- Closing banner — a card with a subtle indigo-tinted border. -->
    <section class="relative mx-auto max-w-6xl px-6 pb-20">
      <div class="sheet flex flex-col items-center gap-5 px-6 py-10 text-center sm:flex-row sm:justify-between sm:px-10 sm:text-left">
        <div>
          <p class="tag tag-action">{{ t('landing.ctaEyebrow') }}</p>
          <p class="mt-2.5 text-xl font-bold tracking-tight">{{ t('landing.ctaTitle') }}</p>
          <p class="mt-1.5 max-w-md text-sm text-muted">{{ t('landing.ctaBody') }}</p>
        </div>
        <NuxtLink to="/courses" class="btn btn-primary btn-lg w-full shrink-0 sm:w-auto">
          {{ t('landing.ctaButton') }}
        </NuxtLink>
      </div>
    </section>

    <!-- Footer -->
    <footer class="border-t border-line px-6 py-8 text-center">
      <p class="text-sm text-muted">
        {{ t('landing.readyToDiveIn') }}
        <NuxtLink to="/courses" class="inline-flex items-center gap-1 font-semibold text-action-ink hover:underline">
          {{ t('landing.openTheCourses') }}
          <ArrowRight :size="14" :stroke-width="1.75" />
        </NuxtLink>
      </p>
    </footer>
  </div>
</template>
