<script setup lang="ts">
import { ArrowRight, Bot, Check, Code2, Command, Dumbbell, Flame, Hammer, RotateCcw, Rocket, Sprout, Target, X, Zap } from '@lucide/vue'
import { getCourseTech } from '~/utils/courseTech'

// Public entry point. Pitch: Mindspace keeps engineers' hands-on skills sharp in
// the age of AI — ten minutes a day — and teaches beginners from the basics.
// The hero is a real, playable drill (not a screenshot); every number below it
// comes from the live catalog.
const { data: courses } = useCourses()
const { data: drills } = useDrills()
const { t } = useLanguage()

// ---- hero: a playable predict-the-output drill ---------------------------
// Answers verified by running the snippets in real Node.
interface HeroDrill { level: 'beginner' | 'intermediate'; code: string; options: string[]; answer: number; why: string }
const heroDrills: HeroDrill[] = [
  {
    level: 'intermediate',
    code: "console.log('a')\nsetTimeout(() => console.log('b'), 0)\nPromise.resolve().then(() => console.log('c'))\nconsole.log('d')",
    options: ['a b c d', 'a d b c', 'a d c b', 'a c d b'],
    answer: 2,
    why: 'home.drill1Why'
  },
  {
    level: 'beginner',
    code: 'const a = [1, 2, 3]\nconst b = a\nb.push(4)\nconsole.log(a.length)',
    options: ['3', '4', 'undefined', 'Error'],
    answer: 1,
    why: 'home.drill2Why'
  },
  {
    level: 'beginner',
    code: 'console.log(typeof null)\nconsole.log(0.1 + 0.2 === 0.3)',
    options: ['null / true', 'object / true', 'null / false', 'object / false'],
    answer: 3,
    why: 'home.drill3Why'
  }
]
const drillIndex = ref(0)
const picked = ref<number | null>(null)
const heroDrill = computed(() => heroDrills[drillIndex.value]!)
const solved = computed(() => picked.value !== null)
function pick(i: number) {
  if (picked.value === null) picked.value = i
}
function nextDrill() {
  drillIndex.value = (drillIndex.value + 1) % heroDrills.length
  picked.value = null
}

// ---- catalog numbers (all real) ------------------------------------------
const totalCourses = computed(() => courses.value?.length ?? 0)
const totalLessons = computed(() => (courses.value ?? []).reduce((sum, c) => sum + c.lessons.length, 0))
const totalDrills = computed(() => drills.value?.length ?? 0)
const drillsByCourse = computed(() => {
  const map = new Map<string, number>()
  for (const d of drills.value ?? []) map.set(d.courseSlug, (map.get(d.courseSlug) ?? 0) + 1)
  return map
})

// ---- course grid ----------------------------------------------------------
const levelIcon = { Beginner: Sprout, Intermediate: Zap, Advanced: Rocket } as const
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

// ---- static copy blocks ---------------------------------------------------
const steps = computed(() => [
  { icon: Target, n: '01', title: t('home.step1Title'), body: t('home.step1Body') },
  { icon: Hammer, n: '02', title: t('home.step2Title'), body: t('home.step2Body') },
  { icon: RotateCcw, n: '03', title: t('home.step3Title'), body: t('home.step3Body') }
])
const features = computed(() => [
  { icon: Bot, title: t('features.aiTutor.title'), body: t('features.aiTutor.body') },
  { icon: Code2, title: t('features.highlightedCode.title'), body: t('features.highlightedCode.body') },
  { icon: Check, title: t('features.progress.title'), body: t('features.progress.body') },
  { icon: Command, title: t('features.search.title'), body: t('features.search.body') }
])
const { target: statsTarget, isInView: statsInView } = useInView(0.2)
</script>

<template>
  <div class="min-h-app bg-paper text-ink">
    <!-- Hero -->
    <section class="relative overflow-hidden px-6 pb-10 pt-10 sm:pt-16">
      <div class="home-grid pointer-events-none absolute inset-0" aria-hidden="true" />
      <div class="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 [&>*]:min-w-0 lg:grid-cols-[1.05fr_0.95fr]">
        <div class="reveal text-center lg:text-left" style="--delay: 0s">
          <span class="tag tag-neutral !h-auto max-w-full !whitespace-normal py-1 text-left">
            <Flame :size="12" :stroke-width="2.25" class="text-action-ink" aria-hidden="true" />
            {{ t('home.badge') }}
          </span>
          <h1 class="text-balance mt-5 text-[2.5rem] font-extrabold leading-[1.05] sm:text-6xl [letter-spacing:-0.03em]">
            {{ t('home.title1') }}<br>
            <span class="term">{{ t('home.title2') }}</span>
          </h1>
          <p class="mx-auto mt-6 max-w-[34rem] text-balance text-base leading-relaxed text-muted sm:text-lg lg:mx-0">
            {{ t('home.body') }}
          </p>
          <div class="mt-8 flex flex-col items-center gap-4 sm:flex-row sm:justify-center lg:justify-start">
            <NuxtLink to="/practice" class="btn btn-primary btn-lg w-full sm:w-auto">
              <Dumbbell :size="18" :stroke-width="2" aria-hidden="true" />
              {{ t('home.ctaPrimary') }}
            </NuxtLink>
            <NuxtLink to="/courses" class="group inline-flex items-center gap-1.5 text-sm font-semibold text-ink-2 transition-colors hover:text-ink">
              {{ t('landing.exploreCourses') }}
              <ArrowRight :size="14" :stroke-width="2" class="transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </NuxtLink>
          </div>
          <ul class="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-1.5 text-xs font-medium text-muted lg:justify-start">
            <li v-for="k in ['home.trust1', 'home.trust2', 'home.trust3']" :key="k" class="inline-flex items-center gap-1.5">
              <Check :size="12" :stroke-width="3" class="text-action-ink" aria-hidden="true" />{{ t(k) }}
            </li>
          </ul>
        </div>

        <!-- Playable drill, floating on isometric blocks -->
        <div class="reveal relative mx-auto w-full max-w-lg" style="--delay: 0.12s">
          <svg class="home-blocks pointer-events-none absolute -right-10 -top-12 hidden w-40 sm:block" viewBox="0 0 120 120" fill="none" aria-hidden="true">
            <g class="blk blk-a"><path d="M60 8 100 30 60 52 20 30Z" fill="rgb(var(--action))" stroke="rgb(var(--edge))" stroke-width="2"/><path d="M20 30v28l40 22V52Z" fill="rgb(var(--raised))" stroke="rgb(var(--edge))" stroke-width="2"/><path d="M100 30v28L60 80V52Z" fill="rgb(var(--done))" stroke="rgb(var(--edge))" stroke-width="2"/></g>
          </svg>
          <svg class="home-blocks pointer-events-none absolute -bottom-10 -left-8 hidden w-28 sm:block" viewBox="0 0 120 120" fill="none" aria-hidden="true">
            <g class="blk blk-b"><path d="M60 8 100 30 60 52 20 30Z" fill="rgb(var(--problem))" stroke="rgb(var(--edge))" stroke-width="2"/><path d="M20 30v28l40 22V52Z" fill="rgb(var(--raised))" stroke="rgb(var(--edge))" stroke-width="2"/><path d="M100 30v28L60 80V52Z" fill="rgb(var(--paper-2))" stroke="rgb(var(--edge))" stroke-width="2"/></g>
          </svg>

          <div class="sheet relative overflow-hidden">
            <div class="flex items-center justify-between border-b border-line px-4 py-3">
              <span class="tag tag-action">{{ t('home.drillTag') }}</span>
              <span class="font-mono text-[11px] text-muted">{{ t(heroDrill.level === 'beginner' ? 'landing.filterBeginner' : 'landing.filterIntermediate') }} · Node.js</span>
            </div>
            <pre class="max-w-full overflow-x-auto bg-paper-2 px-5 py-4 font-mono text-[13px] leading-relaxed"><code>{{ heroDrill.code }}</code></pre>
            <div class="p-4">
              <p class="mb-3 text-label font-bold text-ink-2">{{ t('home.drillQuestion') }}</p>
              <div class="grid grid-cols-2 gap-2">
                <button
                  v-for="(opt, i) in heroDrill.options"
                  :key="opt"
                  type="button"
                  :disabled="solved"
                  class="flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left font-mono text-sm transition-[transform,background-color,border-color] duration-150 enabled:hover:-translate-y-0.5 enabled:hover:border-edge"
                  :class="solved ? (i === heroDrill.answer ? 'border-edge bg-done' : i === picked ? 'border-edge bg-problem' : 'border-line bg-raised opacity-60') : 'border-line bg-raised'"
                  @click="pick(i)"
                >
                  <span>{{ opt }}</span>
                  <Check v-if="solved && i === heroDrill.answer" :size="14" :stroke-width="3" aria-hidden="true" />
                  <X v-else-if="solved && i === picked" :size="14" :stroke-width="3" aria-hidden="true" />
                </button>
              </div>
              <div aria-live="polite">
                <div v-if="solved" class="mt-4 space-y-3">
                  <p class="font-reading text-sm leading-relaxed text-ink-2">
                    <strong class="text-ink">{{ picked === heroDrill.answer ? t('lab.correct') : t('lab.notQuite') }}.</strong>
                    {{ t(heroDrill.why) }}
                  </p>
                  <div class="flex flex-wrap items-center gap-3">
                    <button type="button" class="btn btn-secondary btn-sm" @click="nextDrill">{{ t('home.drillNext') }}</button>
                    <NuxtLink to="/practice" class="inline-flex items-center gap-1 text-sm font-semibold text-action-ink hover:underline">
                      {{ t('home.drillMore', { n: totalDrills || 100 }) }}
                      <ArrowRight :size="14" :stroke-width="2" aria-hidden="true" />
                    </NuxtLink>
                  </div>
                </div>
                <p v-else class="mt-4 text-xs text-muted">{{ t('home.drillHint') }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Numbers (live) -->
    <section ref="statsTarget" class="px-6 pb-6 pt-6 sm:pt-10">
      <dl class="sheet mx-auto grid max-w-6xl grid-cols-2 divide-line sm:grid-cols-4 sm:divide-x">
        <div v-for="(s, i) in [{ v: totalCourses, k: 'home.statCourses' }, { v: totalLessons, k: 'home.statLessons' }, { v: totalDrills, k: 'home.statDrills' }, { v: 10, k: 'home.statMinutes' }]" :key="s.k" class="reveal px-5 py-6 text-center" :style="{ '--delay': `${i * 0.06}s` }">
          <dt class="text-xs font-medium uppercase tracking-[0.12em] text-muted">{{ t(s.k) }}</dt>
          <dd class="mt-1.5 text-4xl font-extrabold tabular-nums tracking-tight transition-opacity duration-700" :class="statsInView ? 'opacity-100' : 'opacity-0'">{{ s.v }}</dd>
        </div>
      </dl>
    </section>

    <!-- How a session works -->
    <section class="mx-auto max-w-6xl px-6 py-14 sm:py-20">
      <p class="eyebrow text-center">{{ t('home.howEyebrow') }}</p>
      <h2 class="text-balance mx-auto mt-2 max-w-2xl text-center text-3xl font-extrabold tracking-tight sm:text-4xl">{{ t('home.howTitle') }}</h2>
      <ol class="mt-10 grid gap-4 md:grid-cols-3">
        <li v-for="(s, i) in steps" :key="s.n" class="reveal card group relative p-6 transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-pop" :style="{ '--delay': `${i * 0.08}s` }">
          <span class="absolute right-5 top-4 font-mono text-5xl font-extrabold text-line-strong/60 select-none" aria-hidden="true">{{ s.n }}</span>
          <span class="tile size-11 bg-action text-ink"><component :is="s.icon" :size="20" :stroke-width="1.9" aria-hidden="true" /></span>
          <h3 class="mt-5 text-xl font-bold tracking-tight">{{ s.title }}</h3>
          <p class="mt-2 text-sm leading-relaxed text-muted">{{ s.body }}</p>
        </li>
      </ol>
    </section>

    <!-- Two audiences -->
    <section class="border-y border-line bg-paper-2 px-6 py-14 sm:py-20">
      <div class="mx-auto grid max-w-6xl gap-5 md:grid-cols-2">
        <article class="sheet p-7">
          <span class="tag tag-action"><Sprout :size="12" :stroke-width="2" aria-hidden="true" />{{ t('home.newTag') }}</span>
          <h3 class="mt-4 text-2xl font-extrabold tracking-tight">{{ t('home.newTitle') }}</h3>
          <ul class="mt-4 space-y-2.5 text-sm text-ink-2">
            <li v-for="k in ['home.new1', 'home.new2', 'home.new3']" :key="k" class="flex gap-2.5"><Check :size="16" :stroke-width="3" class="mt-0.5 shrink-0 text-action-ink" aria-hidden="true" />{{ t(k) }}</li>
          </ul>
          <NuxtLink to="/courses" class="btn btn-secondary btn-md mt-6">{{ t('home.newCta') }}</NuxtLink>
        </article>
        <article class="sheet p-7">
          <span class="tag tag-neutral"><Rocket :size="12" :stroke-width="2" aria-hidden="true" />{{ t('home.proTag') }}</span>
          <h3 class="mt-4 text-2xl font-extrabold tracking-tight">{{ t('home.proTitle') }}</h3>
          <ul class="mt-4 space-y-2.5 text-sm text-ink-2">
            <li v-for="k in ['home.pro1', 'home.pro2', 'home.pro3']" :key="k" class="flex gap-2.5"><Check :size="16" :stroke-width="3" class="mt-0.5 shrink-0 text-action-ink" aria-hidden="true" />{{ t(k) }}</li>
          </ul>
          <NuxtLink to="/practice" class="btn btn-primary btn-md mt-6">{{ t('home.proCta') }}</NuxtLink>
        </article>
      </div>
    </section>

    <!-- Courses -->
    <section v-if="courses?.length" class="mx-auto max-w-6xl px-6 py-14 sm:py-20">
      <div class="mb-6 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <h2 class="text-3xl font-extrabold tracking-tight sm:text-4xl">{{ t('landing.startWithACourse') }}</h2>
        <NuxtLink to="/courses" class="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-action-ink hover:underline">
          {{ t('landing.viewAll') }}<ArrowRight :size="14" :stroke-width="1.75" aria-hidden="true" />
        </NuxtLink>
      </div>
      <div class="mb-7 flex flex-wrap gap-2" role="group" :aria-label="t('landing.filterLabel')">
        <button v-for="level in levels" :key="level" type="button" class="nav-tab" :class="{ 'nav-tab-active': selectedLevel === level }" :aria-pressed="selectedLevel === level" @click="selectedLevel = level">
          {{ t(levelLabelKey[level]) }}
        </button>
      </div>
      <div v-if="filteredCourses.length" class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <NuxtLink
          v-for="course in filteredCourses"
          :key="course.id"
          :to="firstLessonId(course) ? `/courses/${firstLessonId(course)}` : '/courses'"
          class="sheet group flex flex-col gap-4 p-5 transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:border-edge hover:shadow-pop"
        >
          <div class="flex items-start justify-between gap-3">
            <TechLogo :tech="getCourseTech(course)" :size="48" />
            <span class="tag tag-action">
              <component :is="levelIcon[getCourseLevel(course)]" :size="12" :stroke-width="2" aria-hidden="true" />
              {{ t(levelLabelKey[getCourseLevel(course)]) }}
            </span>
          </div>
          <div>
            <h3 class="text-lg font-bold tracking-tight">{{ course.title }}</h3>
            <p v-if="course.descriptionEn" class="mt-1.5 line-clamp-2 text-sm text-muted">{{ course.descriptionEn }}</p>
          </div>
          <div class="mt-auto flex items-center justify-between gap-2 text-xs text-muted">
            <span class="font-mono">
              {{ course.lessons.length }} {{ t(course.lessons.length === 1 ? 'common.lesson' : 'common.lessons') }}
              <template v-if="drillsByCourse.get(course.slug)"> · {{ drillsByCourse.get(course.slug) }} {{ t('home.drillsWord') }}</template>
            </span>
            <span class="inline-flex items-center gap-1 text-sm font-semibold text-action-ink">
              {{ t('landing.tryItYourself') }}<ArrowRight :size="14" :stroke-width="1.75" class="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </div>
        </NuxtLink>
      </div>
      <p v-else class="sheet border-dashed p-10 text-center text-sm text-muted">{{ t('landing.noLevelMatches') }}</p>
    </section>

    <!-- Features -->
    <section class="border-y border-line bg-paper-2 px-6 py-14 sm:py-20">
      <div class="mx-auto max-w-5xl">
        <h2 class="mb-8 text-center text-3xl font-extrabold tracking-tight sm:text-4xl">{{ t('landing.whyMindspace') }}</h2>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <article v-for="feature in features" :key="feature.title" class="card p-6 transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-pop">
            <span class="tile size-9 bg-action text-ink"><component :is="feature.icon" :size="18" :stroke-width="1.75" aria-hidden="true" /></span>
            <h3 class="mt-4 text-lg font-bold tracking-tight">{{ feature.title }}</h3>
            <p class="mt-1.5 text-sm leading-relaxed text-muted">{{ feature.body }}</p>
          </article>
        </div>
      </div>
    </section>

    <!-- Closing CTA -->
    <section class="mx-auto max-w-6xl px-6 py-14 sm:py-20">
      <div class="sheet relative overflow-hidden px-6 py-12 text-center sm:px-12">
        <div class="home-grid pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
        <div class="relative">
          <h2 class="text-balance mx-auto max-w-xl text-3xl font-extrabold tracking-tight sm:text-4xl">{{ t('home.finalTitle') }}</h2>
          <p class="mx-auto mt-3 max-w-md text-sm text-muted sm:text-base">{{ t('home.finalBody') }}</p>
          <div class="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <NuxtLink to="/practice" class="btn btn-primary btn-lg w-full sm:w-auto">
              <Dumbbell :size="18" :stroke-width="2" aria-hidden="true" />{{ t('home.ctaPrimary') }}
            </NuxtLink>
            <NuxtLink to="/signup" class="btn btn-secondary btn-lg w-full sm:w-auto">{{ t('home.finalSecondary') }}</NuxtLink>
          </div>
        </div>
      </div>
    </section>

    <footer class="border-t border-line px-6 py-8 text-center">
      <p class="text-sm text-muted">
        {{ t('landing.readyToDiveIn') }}
        <NuxtLink to="/courses" class="inline-flex items-center gap-1 font-semibold text-action-ink hover:underline">
          {{ t('landing.openTheCourses') }}<ArrowRight :size="14" :stroke-width="1.75" aria-hidden="true" />
        </NuxtLink>
      </p>
    </footer>
  </div>
</template>

<style scoped>
/* Faint isometric grid, echoing the hero blocks. */
.home-grid {
  background-image:
    linear-gradient(30deg, rgb(var(--line-soft)) 1px, transparent 1px),
    linear-gradient(150deg, rgb(var(--line-soft)) 1px, transparent 1px);
  background-size: 56px 32px;
  mask-image: radial-gradient(ellipse at 50% 30%, #000 20%, transparent 75%);
  -webkit-mask-image: radial-gradient(ellipse at 50% 30%, #000 20%, transparent 75%);
  opacity: 0.8;
}
.blk { transform-box: fill-box; transform-origin: center; animation: blk-float 6s ease-in-out infinite; }
.blk-b { animation-delay: -3s; animation-duration: 7s; }
@keyframes blk-float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-10px); }
}
@media (prefers-reduced-motion: reduce) {
  .blk { animation: none; }
}
</style>
