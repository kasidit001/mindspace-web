<script setup lang="ts">
import { ArrowRight, ArrowUpRight, Check, X } from '@lucide/vue'
import { getCourseTech } from '~/utils/courseTech'

// Landing page: a terminal-first bento. The hero is a playable drill; every
// number outside the labelled samples comes from the live catalog.
const { data: courses } = useCourses()
const { data: drills } = useDrills()
const { t } = useLanguage()
const { courseTitle, tagLabel } = useCourseLabels()

// ---- retention chart (illustrative model) ---------------------------------
const DAYS = 30
const W = 900
const H = 240
const PAD = { l: 8, r: 8, t: 22, b: 30 }
const xOf = (d: number) => PAD.l + (d / DAYS) * (W - PAD.l - PAD.r)
const yOf = (r: number) => PAD.t + (1 - r) * (H - PAD.t - PAD.b)
const reviewDays = [1, 3, 7, 16]
const stability = [1.6, 3.4, 7.5, 17, 40]
function retentionAt(day: number): number {
  let k = 0
  let last = 0
  for (let i = 0; i < reviewDays.length; i++) if (day >= reviewDays[i]!) { k = i + 1; last = reviewDays[i]! }
  return Math.exp(-(day - last) / stability[k]!)
}
const keptPath = computed(() => {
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

// ---- motion: scroll reveal + count-up (both skipped for reduced motion) ----
const root = ref<HTMLElement | null>(null)
const motionOn = ref(false)
const shown = reactive<Record<string, number>>({})
function countUp(key: string, to: number) {
  if (!to) { shown[key] = to; return }
  const start = performance.now()
  const tick = (now: number) => {
    const p = Math.min(1, (now - start) / 900)
    shown[key] = Math.round(to * (1 - Math.pow(1 - p, 3)))
    if (p < 1) requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}
let io: IntersectionObserver | null = null
onMounted(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  motionOn.value = true
  io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue
      const el = e.target as HTMLElement
      el.classList.add('in')
      io?.unobserve(el)
    }
  }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' })
  root.value?.querySelectorAll('.rv').forEach((el) => io!.observe(el))
})
onBeforeUnmount(() => io?.disconnect())
const stats = computed(() => [
  { key: 'c', v: totalCourses.value, label: 'home.statCourses' },
  { key: 'l', v: totalLessons.value, label: 'home.statLessons' },
  { key: 'd', v: totalDrills.value, label: 'home.statDrills' }
])
const statsEl = ref<HTMLElement | null>(null)
watch([statsEl, stats], ([el, list]) => {
  if (!el || !motionOn.value || !list.every((x) => x.v > 0) || 'c' in shown) return
  const o = new IntersectionObserver(([en]) => {
    if (!en?.isIntersecting) return
    o.disconnect()
    list.forEach((x) => countUp(x.key, x.v))
  }, { threshold: 0.5 })
  o.observe(el)
  for (const x of list) shown[x.key] = 0
}, { immediate: true, flush: 'post' })
const statValue = (x: { key: string; v: number }) => (motionOn.value && x.key in shown ? shown[x.key] : x.v)

// ---- ticker: real course titles, repeated so the loop has no seam ---------
const tickerItems = computed(() => {
  const titles = (courses.value ?? []).map((c) => courseTitle(c.slug, c.title))
  return titles.length ? [...titles, ...titles] : []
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
  <div ref="root" class="landing grid-paper min-h-app overflow-x-clip bg-paper text-ink" :class="{ 'rv-on': motionOn }">
    <div v-if="tickerItems.length" class="ticker band" aria-hidden="true">
      <div class="ticker-track"><span v-for="(title, i) in tickerItems" :key="i" class="ticker-item">{{ title }}<b>/</b></span></div>
    </div>

    <!-- Hero: headline left, playable terminal right -->
    <section class="mx-auto max-w-6xl px-6 pb-10 pt-10 sm:pt-16">
      <div class="grid items-start gap-10 [&>*]:min-w-0 lg:grid-cols-[1fr_1.05fr] lg:gap-14">
        <div class="reveal" style="--delay: 0s">
          <p class="tag">{{ t('home.kicker') }}</p>
          <h1 class="mt-5 text-balance font-extrabold leading-[0.98] tracking-tight [font-size:clamp(2.5rem,6.2vw,5rem)]">{{ t('home.title') }}</h1>
          <p class="mt-6 max-w-lg text-base leading-relaxed text-ink-2 sm:text-lg">{{ t('home.body') }}</p>
          <div class="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <NuxtLink to="/practice" class="btn btn-primary btn-lg">{{ t('home.ctaPrimary') }}<ArrowRight :size="18" :stroke-width="2.25" aria-hidden="true" /></NuxtLink>
            <NuxtLink to="/courses" class="link-quiet text-sm font-semibold">{{ t('home.ctaSecondary') }}</NuxtLink>
          </div>
        </div>

        <div class="reveal term" style="--delay: 0.1s">
          <div class="term-bar"><i /><i /><i /><span>node predict-{{ drillIndex + 1 }}.js</span></div>
          <div class="term-body">
            <p class="term-dim">$ cat predict-{{ drillIndex + 1 }}.js · {{ t(heroDrill.level) }}</p>
            <pre class="m-0 mt-2 overflow-x-auto text-[13.5px] leading-[1.8]"><code>{{ heroDrill.code }}</code></pre>
            <p class="mt-5 font-bold">&gt; {{ t('home.drillQuestion') }}</p>
            <div class="mt-3 grid gap-2 sm:grid-cols-2">
              <button v-for="(opt, i) in heroDrill.options" :key="opt" type="button" :disabled="solved" class="opt" :class="[solved && i === heroDrill.answer ? 'opt-ok' : '', solved && i === picked && i !== heroDrill.answer ? 'opt-bad' : '', solved && i !== heroDrill.answer && i !== picked ? 'opacity-40' : '']" @click="pick(i)">
                <span class="opt-key">{{ 'ABCD'[i] }}</span>{{ opt }}
                <Check v-if="solved && i === heroDrill.answer" :size="14" :stroke-width="3.5" class="ml-auto" aria-hidden="true" />
                <X v-else-if="solved && i === picked" :size="14" :stroke-width="3.5" class="ml-auto" aria-hidden="true" />
              </button>
            </div>
            <div aria-live="polite" class="mt-4 min-h-[6rem] text-sm leading-relaxed">
              <template v-if="solved">
                <p class="fade-in"><strong :class="picked === heroDrill.answer ? 'term-ok' : 'term-bad'">{{ picked === heroDrill.answer ? t('lab.correct') : t('lab.notQuite') }}.</strong> <span class="term-dim">{{ t(heroDrill.why) }}</span></p>
                <div class="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 font-semibold">
                  <button type="button" class="term-link" @click="nextDrill">{{ t('home.drillNext') }}</button>
                  <NuxtLink to="/practice" class="term-link inline-flex items-center gap-1">{{ t('home.drillMore', { n: totalDrills || 100 }) }}<ArrowUpRight :size="14" :stroke-width="2.25" aria-hidden="true" /></NuxtLink>
                </div>
              </template>
              <p v-else class="term-dim">{{ t('home.drillHint') }}<span class="cursor" aria-hidden="true" /></p>
            </div>
          </div>
        </div>
      </div>

      <!-- Live numbers -->
      <dl ref="statsEl" class="reveal mt-14 grid grid-cols-3 border-2 border-ink bg-paper" style="--delay: 0.2s">
        <div v-for="(n, i) in stats" :key="n.key" class="p-4 sm:p-6" :class="i ? 'border-l-2 border-ink' : ''">
          <dt class="order-2 font-mono text-[11px] uppercase tracking-[0.16em] text-muted">{{ t(n.label) }}</dt>
          <dd class="m-0 font-mono font-extrabold tabular-nums leading-none [font-size:clamp(2rem,6vw,4.5rem)]">{{ statValue(n) }}</dd>
        </div>
      </dl>
    </section>

    <!-- Bento: predict, build, recall, done -->
    <section class="mx-auto max-w-6xl px-6 pt-16 sm:pt-24">
      <p class="tag">{{ t('home.clockLabel') }}</p>
      <div class="mt-6 grid gap-6 [&>*]:min-w-0 lg:grid-cols-6">
        <article class="rv cell lg:col-span-2" style="--i: 0">
          <p class="cell-tag"><b>01</b>{{ t('home.stage1') }}</p>
          <h2 class="cell-title">{{ t('home.predictTitle') }}</h2>
        </article>

        <article class="rv cell lg:col-span-4" style="--i: 1">
          <p class="cell-tag"><b>02</b>{{ t('home.stage2') }}</p>
          <h2 class="cell-title">{{ t('home.buildTitle') }}</h2>
          <p class="cell-body">{{ t('home.buildBody') }}</p>
          <figure class="mt-5">
            <div class="slip"><div class="slip-bar"><i /><i /><i /><span>once.test.js</span></div>
              <pre class="m-0 overflow-x-auto p-5 font-mono text-[13px] leading-[1.9]"><code><span class="opacity-60">function once(fn) { ... }</span>

<span class="bad">✗</span> calls fn only the first time        <span class="opacity-60">expected 1, got 3</span>
<span class="bad">✗</span> returns the first result            <span class="opacity-60">expected "ready a", got "ready b"</span>
<span class="good">✓</span> passes the arguments through

<span class="bad">2 failing</span> · <span class="good">1 passing</span></code></pre></div>
            <figcaption class="mt-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">{{ t('home.sampleNote') }}</figcaption>
          </figure>
        </article>

        <article class="rv cell lg:col-span-4" style="--i: 0">
          <p class="cell-tag"><b>03</b>{{ t('home.stage3') }}</p>
          <h2 class="cell-title">{{ t('home.recallTitle') }}</h2>
          <p class="cell-body">{{ t('home.recallBody') }}</p>
          <figure class="rv chart mt-5">
            <div class="-mx-5 overflow-x-auto px-5 pb-1 sm:mx-0 sm:overflow-visible sm:px-0">
              <svg :viewBox="`0 0 ${W} ${H}`" class="h-auto w-full min-w-[560px] overflow-visible sm:min-w-0" role="img" :aria-label="t('home.chartAlt')">
                <g class="text-line-strong" stroke="currentColor" stroke-width="1">
                  <line v-for="r in [0, 0.5, 1]" :key="r" :x1="PAD.l" :x2="W - PAD.r" :y1="yOf(r)" :y2="yOf(r)" :stroke-dasharray="r === 0 ? '' : '2 6'" />
                </g>
                <g class="fill-muted font-mono" font-size="11">
                  <text v-for="d in [0, 7, 14, 21, 28]" :key="d" :x="xOf(d)" :y="H - 8" :text-anchor="d === 0 ? 'start' : 'middle'">{{ d === 0 ? t('home.chartDay0') : d }}</text>
                  <text :x="W - PAD.r" :y="H - 8" text-anchor="end">{{ t('home.chartDays') }}</text>
                  <text :x="W - PAD.r" :y="yOf(1) - 6" text-anchor="end">100%</text>
                </g>
                <path :d="idlePath" pathLength="1" class="draw draw-1" fill="none" stroke="rgb(var(--rust))" stroke-width="3" stroke-linecap="round" />
                <path :d="keptPath" pathLength="1" class="draw draw-2" fill="none" stroke="rgb(var(--action-ink))" stroke-width="3.5" stroke-linejoin="round" />
                <g v-for="d in reviewDays" :key="d">
                  <line :x1="xOf(d)" :x2="xOf(d)" :y1="yOf(1)" :y2="yOf(0)" class="stroke-line-strong" stroke-width="1" stroke-dasharray="3 5" />
                  <circle :cx="xOf(d)" :cy="yOf(1)" r="5.5" class="fill-paper stroke-ink" stroke-width="2.5" />
                  <text :x="xOf(d)" :y="yOf(1) - 12" text-anchor="middle" class="fill-ink font-mono" font-size="11" font-weight="700">{{ t('home.chartReview', { d }) }}</text>
                </g>
              </svg>
            </div>
            <figcaption class="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1.5 text-xs text-muted">
              <span class="inline-flex items-center gap-2"><i class="key key-idle" />{{ t('home.chartIdle') }}</span>
              <span class="inline-flex items-center gap-2"><i class="key key-kept" />{{ t('home.chartKept') }}</span>
              <span class="sm:ml-auto">{{ t('home.chartNote') }}</span>
            </figcaption>
          </figure>
        </article>

        <article class="rv cell cell-ink lg:col-span-2" style="--i: 1">
          <p class="cell-tag"><b>04</b>{{ t('home.stage4') }}</p>
          <h2 class="cell-title">{{ t('home.doneTitle') }}</h2>
          <p class="cell-body">{{ t('home.doneBody') }}</p>
          <NuxtLink to="/signup" class="link-quiet mt-5 inline-block text-sm font-semibold">{{ t('home.finalSecondary') }}</NuxtLink>
        </article>
      </div>
    </section>

    <!-- Courses as tiles -->
    <section class="mx-auto mt-20 max-w-6xl px-6 sm:mt-28">
      <div class="flex flex-wrap items-end justify-between gap-4 border-b-2 border-ink pb-3">
        <h2 class="text-2xl font-extrabold tracking-tight">{{ t('home.indexSection') }}</h2>
        <div class="flex flex-wrap gap-x-6 gap-y-2" role="group" :aria-label="t('landing.filterLabel')">
          <button v-for="level in levels" :key="level" type="button" class="level-tab text-sm font-semibold" :class="selectedLevel === level ? 'text-ink' : 'text-muted'" :aria-pressed="selectedLevel === level" @click="selectedLevel = level">{{ t(levelLabelKey[level]) }}</button>
        </div>
      </div>
      <ul v-if="filteredCourses.length" :key="selectedLevel" class="mt-6 grid list-none gap-5 p-0 sm:grid-cols-2 lg:grid-cols-3">
        <li v-for="(course, ci) in filteredCourses" :key="course.id" class="tile-in" :style="{ '--i': Math.min(ci, 8) }">
          <NuxtLink :to="firstLessonId(course) ? `/courses/${firstLessonId(course)}` : '/courses'" class="tile group flex h-full flex-col gap-4 p-5">
            <div class="flex items-start justify-between gap-3">
              <TechLogo :tech="getCourseTech(course)" :size="44" />
              <ArrowUpRight :size="20" :stroke-width="2" class="tile-arrow" aria-hidden="true" />
            </div>
            <div class="min-w-0 flex-1">
              <p class="text-lg font-bold leading-snug tracking-tight">{{ courseTitle(course.slug, course.title) }}</p>
              <p v-if="course.descriptionEn" class="tile-meta mt-1 line-clamp-2 text-sm">{{ course.descriptionEn }}</p>
            </div>
            <p class="tile-meta border-t border-dashed border-current pt-3 font-mono text-[11px] uppercase tracking-wider">{{ t(levelLabelKey[getCourseLevel(course)]) }} · {{ course.lessons.length }} {{ t('home.lessonsShort') }}<template v-if="drillsByCourse.get(course.slug)"> · {{ drillsByCourse.get(course.slug) }} {{ t('home.drillsShort') }}</template></p>
          </NuxtLink>
        </li>
      </ul>
      <p v-else class="py-10 text-sm text-muted">{{ t('landing.noLevelMatches') }}</p>
    </section>

    <!-- Close: a prompt -->
    <section class="hatch band mt-24 px-6 py-20 sm:mt-32 sm:py-28">
      <div class="mx-auto max-w-6xl">
        <p class="font-mono text-sm opacity-60">$ {{ t('home.finalBody') }}</p>
        <p class="mt-4 text-balance font-extrabold leading-[1] tracking-tight [font-size:clamp(2.25rem,6vw,5rem)]">{{ t('home.finalTitle') }}<span class="cursor cursor-lg" aria-hidden="true" /></p>
        <NuxtLink to="/practice" class="btn btn-lg final-btn mt-10">{{ t('home.ctaPrimary') }}<ArrowRight :size="18" :stroke-width="2.25" aria-hidden="true" /></NuxtLink>
      </div>
    </section>
  </div>
</template>

<style scoped>
.landing { --rust: 196 84 40; }
.dark .landing { --rust: 234 106 79; }

.grid-paper { background-image: linear-gradient(rgb(var(--line) / 0.55) 1px, transparent 1px), linear-gradient(90deg, rgb(var(--line) / 0.55) 1px, transparent 1px); background-size: 32px 32px; background-position: -1px -1px; }
.tag { display: inline-block; border: 2px solid rgb(var(--ink)); padding: 0.25rem 0.6rem; font-family: ui-monospace, monospace; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.14em; background: rgb(var(--paper)); }

.ticker { overflow: hidden; white-space: nowrap; font-family: ui-monospace, monospace; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.18em; }
.ticker-track { display: inline-flex; animation: tick 60s linear infinite; padding: 0.55rem 0; }
.ticker-item { padding-right: 1.5rem; }
.ticker-item b { padding-left: 1.5rem; color: rgb(var(--rust)); }
@keyframes tick { to { transform: translateX(-50%); } }

/* Terminal: always dark, in both themes, like a real one. */
.term { background: #16140f; color: #efe8da; border: 2px solid rgb(var(--ink)); box-shadow: 10px 10px 0 rgb(var(--rust)); }
.term-bar, .slip-bar { display: flex; align-items: center; gap: 0.4rem; padding: 0.55rem 0.9rem; border-bottom: 2px solid rgb(239 232 218 / 0.2); font-family: ui-monospace, monospace; font-size: 0.6875rem; letter-spacing: 0.12em; }
.term-bar i, .slip-bar i { width: 0.6rem; height: 0.6rem; border: 1.5px solid #efe8da; }
.term-bar i:first-child, .slip-bar i:first-child { background: rgb(var(--rust)); border-color: rgb(var(--rust)); }
.term-bar span, .slip-bar span { margin-left: auto; opacity: 0.6; }
.term-body { padding: 1.25rem; font-family: ui-monospace, monospace; }
.term-dim { color: #efe8da; opacity: 0.55; font-size: 0.8125rem; }
.term-ok { color: #96e0a5; }
.term-bad { color: #f4966e; }
.term-link { text-decoration: underline; text-underline-offset: 4px; text-decoration-color: rgb(var(--rust)); text-decoration-thickness: 2px; }
.opt { display: flex; align-items: center; gap: 0.6rem; padding: 0.55rem 0.7rem; border: 1.5px solid rgb(239 232 218 / 0.35); text-align: left; font-size: 0.8125rem; transition: background 0.15s, border-color 0.15s; }
.opt:enabled:hover { background: #efe8da; color: #16140f; }
.opt-key { display: grid; place-items: center; width: 1.4rem; height: 1.4rem; border: 1.5px solid currentColor; font-size: 0.6875rem; font-weight: 700; }
.opt-ok { border-color: #96e0a5; color: #96e0a5; }
.opt-bad { border-color: #f4966e; color: #f4966e; }
.cursor { display: inline-block; width: 0.55em; height: 1.05em; vertical-align: text-bottom; margin-left: 4px; background: currentColor; animation: blink 1s steps(1) infinite; }
.cursor-lg { width: 0.45em; height: 0.85em; background: rgb(var(--rust)); }
@keyframes blink { 50% { opacity: 0; } }

.cell { position: relative; padding: 1.5rem; border: 2px solid rgb(var(--ink)); background: rgb(var(--paper)); box-shadow: 6px 6px 0 rgb(var(--ink)); }
.cell-ink { background: rgb(var(--ink)); color: rgb(var(--paper)); box-shadow: 6px 6px 0 rgb(var(--rust)); }
.cell-tag { display: flex; align-items: center; gap: 0.6rem; font-family: ui-monospace, monospace; font-size: 0.75rem; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; }
.cell-tag b { display: grid; place-items: center; min-width: 2rem; height: 2rem; background: rgb(var(--rust)); color: #fff; letter-spacing: 0; }
.cell-title { margin-top: 1rem; max-width: 30rem; font-size: clamp(1.5rem, 3vw, 2.25rem); font-weight: 800; line-height: 1.1; letter-spacing: -0.015em; }
.cell-body { margin-top: 0.75rem; max-width: 34rem; line-height: 1.6; opacity: 0.75; }

.slip { border: 2px solid rgb(var(--ink)); --slip-bad: 244 150 110; --slip-good: 150 224 165; }
.dark .landing .slip { --slip-bad: 176 64 28; --slip-good: 30 100 48; }
.slip .bad { color: rgb(var(--slip-bad)); font-weight: 700; }
.slip .good { color: rgb(var(--slip-good)); font-weight: 700; }

.key { display: inline-block; width: 1.75rem; height: 0.2rem; border-radius: 9999px; }
.key-idle { background: rgb(var(--rust)); }
.key-kept { background: rgb(var(--action-ink)); }

.tile { border: 2px solid rgb(var(--ink)); background: rgb(var(--paper)); transition: transform 0.15s, box-shadow 0.15s, background 0.15s, color 0.15s; box-shadow: 0 0 0 rgb(var(--rust)); }
.tile:hover { transform: translate(-4px, -4px); box-shadow: 6px 6px 0 rgb(var(--rust)); background: rgb(var(--ink)); color: rgb(var(--paper)); }
.tile-meta { color: rgb(var(--muted)); transition: color 0.15s; }
.tile:hover .tile-meta { color: rgb(var(--paper) / 0.7); }
.tile-arrow { transition: transform 0.15s; }
.tile:hover .tile-arrow { transform: translate(3px, -3px); }

.level-tab { position: relative; padding-bottom: 0.4rem; transition: color 0.15s; }
.level-tab[aria-pressed='true']::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 3px; background: rgb(var(--rust)); }
.level-tab:hover { color: rgb(var(--ink)); }

.link-quiet { text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 5px; text-decoration-color: rgb(var(--line-strong)); transition: text-decoration-color 0.15s; }
.link-quiet:hover { text-decoration-color: rgb(var(--rust)); }
.cell-ink .link-quiet { text-decoration-color: rgb(var(--paper) / 0.5); }

.hatch { background-image: repeating-linear-gradient(135deg, transparent 0 14px, rgb(var(--paper) / 0.07) 14px 16px); }
.final-btn { background: rgb(var(--paper)); color: rgb(var(--ink)); border: 2px solid rgb(var(--paper)); box-shadow: 5px 5px 0 rgb(var(--rust)); }
.final-btn:hover { transform: translate(-1px, -1px); box-shadow: 7px 7px 0 rgb(var(--rust)); }

/* Scroll reveal: hidden only once JS has confirmed motion is allowed. */
.rv-on .rv:not(.in) { opacity: 0; transform: translateY(16px); }
.rv { transition: opacity 0.6s cubic-bezier(0.16, 1, 0.3, 1), transform 0.6s cubic-bezier(0.16, 1, 0.3, 1); transition-delay: calc(var(--i, 0) * 90ms); }
.rv-on .chart:not(.in) .draw { stroke-dashoffset: 1; }
.draw { stroke-dasharray: 1; stroke-dashoffset: 0; }
.rv-on .draw { transition: stroke-dashoffset 1.6s cubic-bezier(0.4, 0, 0.2, 1); }
.draw-1 { transition-delay: 0.2s !important; }
.draw-2 { transition-delay: 0.6s !important; }

.tile-in { animation: fade-up 0.45s cubic-bezier(0.16, 1, 0.3, 1) both; animation-delay: calc(var(--i, 0) * 45ms); }
.fade-in { animation: fade-up 0.35s ease-out both; }
.opt:enabled:active { transform: scale(0.98); }
.opt-ok { animation: pop 0.35s ease-out; }
@keyframes pop { 40% { transform: scale(1.03); } }
.btn:active { transform: translateY(1px); }

@media (prefers-reduced-motion: reduce) {
  .rv, .draw, .tile-in, .fade-in, .opt-ok { animation: none; transition: none; }
  .cursor, .ticker-track { animation: none; }
  .tile, .tile-arrow, .opt { transition: none; }
}
</style>

<style scoped>
/* Dark treatment, after Algo Lab: rounded panels, hairlines, coral glow. */
.dark .landing .band { background: rgb(var(--card)); color: rgb(var(--ink)); border-block: 1px solid rgb(var(--line)); }
.dark .landing .hatch { background-image: none; background: radial-gradient(60% 120% at 85% 100%, rgb(var(--rust) / 0.16), transparent 70%), rgb(var(--card)); }
.dark .landing .slip { background: rgb(var(--paper-2)); color: rgb(var(--ink)); border: 1px solid rgb(var(--line-strong)); border-radius: 12px; box-shadow: none; overflow: hidden; }
.dark .landing .slip:hover { transform: none; box-shadow: none; }
.dark .landing .slip-bar { border-bottom-color: rgb(var(--line)); }
.dark .landing .slip-bar i { border-color: rgb(var(--muted-2)); }
.dark .landing .term { background: rgb(var(--card)); color: rgb(var(--ink)); border: 1px solid rgb(var(--line-strong)); border-radius: 14px; box-shadow: 0 24px 60px -30px rgb(var(--rust) / 0.5); overflow: hidden; }
.dark .landing .term-bar { border-bottom-color: rgb(var(--line)); }
.dark .landing .term-bar i { border-color: rgb(var(--muted-2)); }
.dark .landing .opt { border-color: rgb(var(--line-strong)); border-radius: 8px; }
.dark .landing .opt:enabled:hover { background: rgb(var(--raised)); color: rgb(var(--ink)); border-color: rgb(var(--rust)); }
.dark .landing .opt-ok { border-color: #8fd6a2; color: #8fd6a2; }
.dark .landing .tag { background: rgb(var(--rust) / 0.14); color: rgb(var(--action-ink)); border: 1px solid rgb(var(--rust) / 0.5); border-radius: 6px; }
.dark .landing .cell { background: rgb(var(--card)); border: 1px solid rgb(var(--line-strong)); border-radius: 14px; box-shadow: none; }
.dark .landing .cell-ink { background: rgb(var(--rust) / 0.1); border-color: rgb(var(--rust) / 0.5); color: rgb(var(--ink)); }
.dark .landing .cell-tag b { border-radius: 6px; }
.dark .landing .tile { background: rgb(var(--card)); border: 1px solid rgb(var(--line-strong)); border-radius: 14px; box-shadow: none; color: rgb(var(--ink)); }
.dark .landing .tile:hover { background: rgb(var(--raised)); color: rgb(var(--ink)); border-color: rgb(var(--rust)); box-shadow: 0 14px 34px -18px rgb(var(--rust) / 0.55); transform: translateY(-3px); }
.dark .landing .tile:hover .tile-meta { color: rgb(var(--muted)); }
.dark .landing .final-btn { background: rgb(var(--rust)); color: #fff; border: 1px solid rgb(255 255 255 / 0.12); border-radius: 10px; box-shadow: 0 10px 28px -8px rgb(var(--rust) / 0.6); }
.dark .landing .final-btn:hover { transform: translateY(-1px); box-shadow: 0 14px 34px -8px rgb(var(--rust) / 0.7); }
.dark .landing dl { border: 1px solid rgb(var(--line-strong)); border-radius: 14px; background: rgb(var(--card)); overflow: hidden; }
.dark .landing dl > div { border-color: rgb(var(--line-strong)); }
.dark .landing .grid-paper { background-image: linear-gradient(rgb(255 255 255 / 0.025) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / 0.025) 1px, transparent 1px); }
.dark .landing .ticker-item b { color: rgb(var(--rust)); }
</style>
