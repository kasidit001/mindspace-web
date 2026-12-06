<script setup lang="ts">
import { ArrowRight, ArrowUpRight, Check, X } from '@lucide/vue'
import { getCourseTech } from '~/utils/courseTech'

// Landing page. One idea drives the layout: practice schedules are a curve you
// can see. The hero draws it, the drill below is playable, the course list is an
// index (rows, not cards), and every figure comes from the live catalog.
const { data: courses } = useCourses()
const { data: drills } = useDrills()
const { t } = useLanguage()

// ---- retention chart (illustrative model, labelled as such) ---------------
// Retention after a review decays as exp(-days / stability). Each review resets
// it to 100% and raises stability. Review days follow the app's default
// schedule: 1, 3, 7 and 16 days.
const DAYS = 30
const W = 900
const H = 280
const PAD = { l: 8, r: 8, t: 18, b: 34 }
const xOf = (d: number) => PAD.l + (d / DAYS) * (W - PAD.l - PAD.r)
const yOf = (r: number) => PAD.t + (1 - r) * (H - PAD.t - PAD.b)
const reviewDays = [1, 3, 7, 16]
const stability = [1.6, 3.4, 7.5, 17, 40]

function retentionAt(day: number): number {
  let k = 0
  let last = 0
  for (let i = 0; i < reviewDays.length; i++) {
    if (day >= reviewDays[i]!) { k = i + 1; last = reviewDays[i]! }
  }
  return Math.exp(-(day - last) / stability[k]!)
}
const practicedPath = computed(() => {
  const pts: string[] = []
  for (let d = 0; d <= DAYS; d += 0.25) {
    if (reviewDays.includes(d)) pts.push(`${xOf(d).toFixed(1)},${yOf(retentionAt(d - 0.001)).toFixed(1)}`)
    pts.push(`${xOf(d).toFixed(1)},${yOf(retentionAt(d)).toFixed(1)}`)
  }
  return 'M' + pts.join(' L')
})
const idlePath = computed(() => {
  const pts: string[] = []
  for (let d = 0; d <= DAYS; d += 0.25) pts.push(`${xOf(d).toFixed(1)},${yOf(Math.exp(-d / stability[0]!)).toFixed(1)}`)
  return 'M' + pts.join(' L')
})
const ticks = [0, 7, 14, 21, 28]

// ---- playable drill (answers verified in real Node) -----------------------
interface HeroDrill { level: 'landing.filterBeginner' | 'landing.filterIntermediate'; code: string; options: string[]; answer: number; why: string }
const heroDrills: HeroDrill[] = [
  { level: 'landing.filterIntermediate', code: "console.log('a')\nsetTimeout(() => console.log('b'), 0)\nPromise.resolve().then(() => console.log('c'))\nconsole.log('d')", options: ['a b c d', 'a d b c', 'a d c b', 'a c d b'], answer: 2, why: 'home.drill1Why' },
  { level: 'landing.filterBeginner', code: 'const a = [1, 2, 3]\nconst b = a\nb.push(4)\nconsole.log(a.length)', options: ['3', '4', 'undefined', 'Error'], answer: 1, why: 'home.drill2Why' },
  { level: 'landing.filterBeginner', code: 'console.log(typeof null)\nconsole.log(0.1 + 0.2 === 0.3)', options: ['null / true', 'object / true', 'null / false', 'object / false'], answer: 3, why: 'home.drill3Why' }
]
const drillIndex = ref(0)
const picked = ref<number | null>(null)
const heroDrill = computed(() => heroDrills[drillIndex.value]!)
const solved = computed(() => picked.value !== null)
function pick(i: number) { if (picked.value === null) picked.value = i }
function nextDrill() { drillIndex.value = (drillIndex.value + 1) % heroDrills.length; picked.value = null }

// ---- catalog numbers (real) -----------------------------------------------
const totalCourses = computed(() => courses.value?.length ?? 0)
const totalLessons = computed(() => (courses.value ?? []).reduce((sum, c) => sum + c.lessons.length, 0))
const totalDrills = computed(() => drills.value?.length ?? 0)
const drillsByCourse = computed(() => {
  const map = new Map<string, number>()
  for (const d of drills.value ?? []) map.set(d.courseSlug, (map.get(d.courseSlug) ?? 0) + 1)
  return map
})

// ---- course index ---------------------------------------------------------
const levels = ['All', 'Beginner', 'Intermediate', 'Advanced'] as const
type LevelFilter = (typeof levels)[number]
const levelLabelKey: Record<LevelFilter, string> = { All: 'landing.filterAll', Beginner: 'landing.filterBeginner', Intermediate: 'landing.filterIntermediate', Advanced: 'landing.filterAdvanced' }
const selectedLevel = ref<LevelFilter>('All')
const filteredCourses = computed(() => {
  const list = courses.value ?? []
  return selectedLevel.value === 'All' ? list : list.filter((course) => getCourseLevel(course) === selectedLevel.value)
})
function firstLessonId(course: { lessons: { id: string; order: number }[] }): string | null {
  return [...course.lessons].sort((a, b) => a.order - b.order)[0]?.id ?? null
}
</script>

<template>
  <div class="min-h-app overflow-x-clip bg-paper text-ink">
    <!-- 00 Hero: headline over the curve it is about -->
    <section class="relative px-6 pt-10 sm:pt-16">
      <div class="mx-auto max-w-6xl">
        <p class="reveal font-mono text-xs uppercase tracking-[0.18em] text-muted" style="--delay: 0s">{{ t('home.kicker') }}</p>
        <h1 class="reveal mt-4 font-extrabold leading-[0.92] [letter-spacing:-0.045em] [font-size:clamp(2.5rem,6.6vw,5.75rem)]" style="--delay: 0.05s">
          {{ t('home.title1') }}<br>
          <span class="idle-word">{{ t('home.title2') }}</span>
        </h1>
        <div class="reveal mt-8 grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end" style="--delay: 0.12s">
          <p class="max-w-xl text-base leading-relaxed text-ink-2 sm:text-lg">{{ t('home.body') }}</p>
          <div class="flex flex-wrap items-center gap-x-6 gap-y-3">
            <NuxtLink to="/practice" class="btn btn-primary btn-lg">{{ t('home.ctaPrimary') }}<ArrowRight :size="18" :stroke-width="2.25" aria-hidden="true" /></NuxtLink>
            <NuxtLink to="/courses" class="link-quiet text-sm font-semibold">{{ t('home.ctaSecondary') }}</NuxtLink>
          </div>
        </div>

        <figure class="reveal mt-12 sm:mt-16" style="--delay: 0.2s">
          <div class="-mx-6 overflow-x-auto px-6 pb-1 sm:mx-0 sm:overflow-visible sm:px-0"><svg :viewBox="`0 0 ${W} ${H}`" class="chart h-auto w-full min-w-[640px] overflow-visible sm:min-w-0" role="img" :aria-label="t('home.chartAlt')">
            <g class="text-line-strong" stroke="currentColor" stroke-width="1">
              <line v-for="r in [0, 0.5, 1]" :key="r" :x1="PAD.l" :x2="W - PAD.r" :y1="yOf(r)" :y2="yOf(r)" :stroke-dasharray="r === 0 ? '' : '2 6'" />
            </g>
            <g class="fill-muted font-mono" font-size="11">
              <text v-for="d in ticks" :key="d" :x="xOf(d)" :y="H - 10" :text-anchor="d === 0 ? 'start' : 'middle'">{{ d === 0 ? t('home.chartDay0') : d }}</text>
              <text :x="W - PAD.r" :y="H - 10" text-anchor="end">{{ t('home.chartDays') }}</text>
              <text :x="W - PAD.r" :y="yOf(1) - 6" text-anchor="end">100%</text>
            </g>
            <path :d="idlePath" class="line line-idle" fill="none" stroke-width="3" stroke-linecap="round" pathLength="1" />
            <path :d="practicedPath" class="line line-kept" fill="none" stroke-width="3.5" stroke-linejoin="round" pathLength="1" />
            <g v-for="d in reviewDays" :key="d" class="tick">
              <line :x1="xOf(d)" :x2="xOf(d)" :y1="yOf(1)" :y2="yOf(0)" class="stroke-line-strong" stroke-width="1" stroke-dasharray="3 5" />
              <circle :cx="xOf(d)" :cy="yOf(1)" r="5.5" class="fill-paper stroke-ink" stroke-width="2.5" />
              <text :x="xOf(d)" :y="yOf(1) - 12" text-anchor="middle" class="fill-ink font-mono" font-size="11" font-weight="700">{{ t('home.chartReview', { d }) }}</text>
            </g>
          </svg></div>
          <figcaption class="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1.5 text-xs text-muted">
            <span class="inline-flex items-center gap-2"><i class="key key-idle" />{{ t('home.chartIdle') }}</span>
            <span class="inline-flex items-center gap-2"><i class="key key-kept" />{{ t('home.chartKept') }}</span>
            <span class="sm:ml-auto">{{ t('home.chartNote') }}</span>
          </figcaption>
        </figure>
      </div>
    </section>

    <!-- 01 Drill -->
    <section class="mx-auto mt-24 max-w-6xl border-t-2 border-ink px-6 pt-6 sm:mt-32">
      <div class="grid gap-x-12 gap-y-8 lg:grid-cols-[11rem_1fr]">
        <header class="lg:pt-1">
          <p class="font-mono text-xs font-bold tracking-[0.18em]">01</p>
          <h2 class="mt-1 text-lg font-bold">{{ t('home.drillSection') }}</h2>
          <p class="mt-3 max-w-[16rem] text-sm leading-relaxed text-muted">{{ t('home.drillIntro') }}</p>
        </header>

        <div class="grid items-start gap-6 md:grid-cols-[1.1fr_1fr]">
          <pre class="slip m-0 overflow-x-auto bg-ink p-6 font-mono text-[13.5px] leading-[1.8] text-paper"><code>{{ heroDrill.code }}</code></pre>
          <div>
            <p class="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">{{ t(heroDrill.level) }} · Node.js</p>
            <p class="mt-2 text-xl font-bold tracking-tight">{{ t('home.drillQuestion') }}</p>
            <div class="mt-4 divide-y divide-line border-y border-line">
              <button
                v-for="(opt, i) in heroDrill.options"
                :key="opt"
                type="button"
                :disabled="solved"
                class="group flex w-full items-center gap-3 py-3 text-left font-mono text-sm transition-colors enabled:hover:bg-paper-2"
                :class="solved && i !== heroDrill.answer && i !== picked ? 'opacity-45' : ''"
                @click="pick(i)"
              >
                <span class="grid size-6 shrink-0 place-items-center rounded-full border border-ink text-[11px] font-bold" :class="solved && i === heroDrill.answer ? 'bg-done' : solved && i === picked ? 'bg-problem' : ''">
                  <Check v-if="solved && i === heroDrill.answer" :size="12" :stroke-width="3.5" aria-hidden="true" />
                  <X v-else-if="solved && i === picked" :size="12" :stroke-width="3.5" aria-hidden="true" />
                  <template v-else>{{ 'ABCD'[i] }}</template>
                </span>
                {{ opt }}
              </button>
            </div>
            <div aria-live="polite" class="mt-4 min-h-[5.5rem]">
              <template v-if="solved">
                <p class="font-reading text-sm leading-relaxed text-ink-2"><strong class="text-ink">{{ picked === heroDrill.answer ? t('lab.correct') : t('lab.notQuite') }}.</strong> {{ t(heroDrill.why) }}</p>
                <div class="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold">
                  <button type="button" class="link-quiet" @click="nextDrill">{{ t('home.drillNext') }}</button>
                  <NuxtLink to="/practice" class="link-quiet inline-flex items-center gap-1">{{ t('home.drillMore', { n: totalDrills || 100 }) }}<ArrowUpRight :size="14" :stroke-width="2.25" aria-hidden="true" /></NuxtLink>
                </div>
              </template>
              <p v-else class="text-sm text-muted">{{ t('home.drillHint') }}</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 02 Index of courses -->
    <section class="mx-auto mt-24 max-w-6xl border-t-2 border-ink px-6 pt-6 sm:mt-32">
      <div class="grid gap-x-12 gap-y-8 lg:grid-cols-[11rem_1fr]">
        <header class="lg:pt-1">
          <p class="font-mono text-xs font-bold tracking-[0.18em]">02</p>
          <h2 class="mt-1 text-lg font-bold">{{ t('home.indexSection') }}</h2>
          <dl class="mt-3 space-y-1 font-mono text-sm tabular-nums">
            <div class="flex gap-2"><dt class="w-9 text-right font-bold">{{ totalCourses }}</dt><dd class="text-muted">{{ t('home.statCourses') }}</dd></div>
            <div class="flex gap-2"><dt class="w-9 text-right font-bold">{{ totalLessons }}</dt><dd class="text-muted">{{ t('home.statLessons') }}</dd></div>
            <div class="flex gap-2"><dt class="w-9 text-right font-bold">{{ totalDrills }}</dt><dd class="text-muted">{{ t('home.statDrills') }}</dd></div>
          </dl>
        </header>

        <div>
          <div class="flex flex-wrap gap-x-6 gap-y-2 border-b border-line pb-3" role="group" :aria-label="t('landing.filterLabel')">
            <button v-for="level in levels" :key="level" type="button" class="level-tab text-sm font-semibold" :class="selectedLevel === level ? 'text-ink' : 'text-muted'" :aria-pressed="selectedLevel === level" @click="selectedLevel = level">
              {{ t(levelLabelKey[level]) }}
            </button>
          </div>
          <ul v-if="filteredCourses.length">
            <li v-for="course in filteredCourses" :key="course.id" class="border-b border-line">
              <NuxtLink :to="firstLessonId(course) ? `/courses/${firstLessonId(course)}` : '/courses'" class="row group grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-1 py-4 sm:grid-cols-[auto_1fr_8rem_8rem_auto]">
                <TechLogo :tech="getCourseTech(course)" :size="40" />
                <span class="min-w-0">
                  <span class="block truncate text-base font-bold tracking-tight sm:text-lg">{{ course.title }}</span>
                  <span v-if="course.descriptionEn" class="mt-0.5 line-clamp-1 text-sm text-muted">{{ course.descriptionEn }}</span>
                </span>
                <span class="hidden font-mono text-xs uppercase tracking-wider text-muted sm:block">{{ t(levelLabelKey[getCourseLevel(course)]) }}</span>
                <span class="hidden text-right font-mono text-xs tabular-nums text-muted sm:block">
                  {{ course.lessons.length }} {{ t('home.lessonsShort') }}<template v-if="drillsByCourse.get(course.slug)"> · {{ drillsByCourse.get(course.slug) }} {{ t('home.drillsShort') }}</template>
                </span>
                <ArrowUpRight :size="20" :stroke-width="2" class="arrow text-ink" aria-hidden="true" />
              </NuxtLink>
            </li>
          </ul>
          <p v-else class="py-10 text-sm text-muted">{{ t('landing.noLevelMatches') }}</p>
        </div>
      </div>
    </section>

    <!-- 03 Two ways in -->
    <section class="mx-auto mt-24 max-w-6xl border-t-2 border-ink px-6 pt-6 sm:mt-32">
      <div class="grid gap-x-12 gap-y-8 lg:grid-cols-[11rem_1fr]">
        <header class="lg:pt-1">
          <p class="font-mono text-xs font-bold tracking-[0.18em]">03</p>
          <h2 class="mt-1 text-lg font-bold">{{ t('home.pathsSection') }}</h2>
        </header>
        <div class="grid gap-10 md:grid-cols-2 md:gap-0 md:divide-x md:divide-line">
          <article class="md:pr-10">
            <h3 class="text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">{{ t('home.newTitle') }}</h3>
            <ol class="mt-5 space-y-3 text-sm leading-relaxed text-ink-2">
              <li v-for="(k, i) in ['home.new1', 'home.new2', 'home.new3']" :key="k" class="flex gap-3"><span class="font-mono text-xs font-bold text-muted">{{ String(i + 1).padStart(2, '0') }}</span>{{ t(k) }}</li>
            </ol>
            <NuxtLink to="/courses" class="link-quiet mt-6 inline-flex items-center gap-1.5 text-sm font-semibold">{{ t('home.newCta') }}<ArrowRight :size="14" :stroke-width="2.25" aria-hidden="true" /></NuxtLink>
          </article>
          <article class="md:pl-10">
            <h3 class="text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">{{ t('home.proTitle') }}</h3>
            <ol class="mt-5 space-y-3 text-sm leading-relaxed text-ink-2">
              <li v-for="(k, i) in ['home.pro1', 'home.pro2', 'home.pro3']" :key="k" class="flex gap-3"><span class="font-mono text-xs font-bold text-muted">{{ String(i + 1).padStart(2, '0') }}</span>{{ t(k) }}</li>
            </ol>
            <NuxtLink to="/practice" class="link-quiet mt-6 inline-flex items-center gap-1.5 text-sm font-semibold">{{ t('home.proCta') }}<ArrowRight :size="14" :stroke-width="2.25" aria-hidden="true" /></NuxtLink>
          </article>
        </div>
      </div>
    </section>

    <!-- Close -->
    <section class="mt-24 bg-ink px-6 py-20 text-paper sm:mt-32 sm:py-28">
      <div class="mx-auto max-w-6xl">
        <p class="font-extrabold leading-[0.95] [letter-spacing:-0.04em] [font-size:clamp(2.25rem,7vw,5.5rem)]">{{ t('home.finalTitle') }}</p>
        <div class="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
          <NuxtLink to="/practice" class="btn btn-lg final-btn">{{ t('home.ctaPrimary') }}<ArrowRight :size="18" :stroke-width="2.25" aria-hidden="true" /></NuxtLink>
          <NuxtLink to="/signup" class="text-sm font-semibold underline decoration-2 underline-offset-4 hover:decoration-[rgb(var(--rust))]">{{ t('home.finalSecondary') }}</NuxtLink>
          <span class="text-sm opacity-60">{{ t('home.finalBody') }}</span>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
/* Rust is local to the landing page: the color of the curve that falls. */
div { --rust: 196 84 40; }
:global(.dark) div { --rust: 238 142 98; }

.idle-word {
  background-image: linear-gradient(rgb(var(--rust)), rgb(var(--rust)));
  background-repeat: no-repeat;
  background-position: 0 92%;
  background-size: 100% 0.09em;
  padding-bottom: 0.04em;
}
.line { stroke-dasharray: 1; stroke-dashoffset: 1; animation: draw 1.8s cubic-bezier(0.3, 0.7, 0.2, 1) 0.45s forwards; }
.line-idle { stroke: rgb(var(--rust)); animation-duration: 1.2s; }
.line-kept { stroke: rgb(var(--action-ink)); animation-delay: 0.9s; animation-duration: 2.4s; }
@keyframes draw { to { stroke-dashoffset: 0; } }
.tick { opacity: 0; animation: pop 0.4s ease-out forwards; }
.tick:nth-of-type(4) { animation-delay: 1.3s; }
.tick:nth-of-type(5) { animation-delay: 1.7s; }
.tick:nth-of-type(6) { animation-delay: 2.1s; }
.tick:nth-of-type(7) { animation-delay: 2.5s; }
@keyframes pop { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
.key { display: inline-block; width: 1.75rem; height: 0.2rem; border-radius: 9999px; }
.key-idle { background: rgb(var(--rust)); }
.key-kept { background: rgb(var(--action-ink)); }

/* A printed slip: square corners and a hard offset shadow, not a soft card. */
.slip { box-shadow: 8px 8px 0 rgb(var(--action)); border: 2px solid rgb(var(--ink)); }

.level-tab { position: relative; padding-bottom: 0.7rem; margin-bottom: -0.8rem; transition: color 0.15s; }
.level-tab[aria-pressed='true']::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 3px; background: rgb(var(--rust)); }
.level-tab:hover { color: rgb(var(--ink)); }

.row { transition: padding-left 0.2s ease, background-color 0.2s ease; }
.row:hover { padding-left: 0.75rem; background-color: rgb(var(--paper-2)); }
.row .arrow { transition: transform 0.2s ease; }
.row:hover .arrow { transform: translate(3px, -3px); }

.link-quiet { text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 5px; text-decoration-color: rgb(var(--line-strong)); transition: text-decoration-color 0.15s; }
.link-quiet:hover { text-decoration-color: rgb(var(--rust)); }

.final-btn { background: rgb(var(--paper)); color: rgb(var(--ink)); border: 2px solid rgb(var(--paper)); box-shadow: 5px 5px 0 rgb(var(--rust)); }
.final-btn:hover { transform: translate(-1px, -1px); box-shadow: 7px 7px 0 rgb(var(--rust)); }

@media (prefers-reduced-motion: reduce) {
  .line, .tick { animation: none; stroke-dashoffset: 0; opacity: 1; }
  .row, .row .arrow { transition: none; }
}
</style>
