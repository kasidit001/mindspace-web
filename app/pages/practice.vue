<script setup lang="ts">
definePageMeta({ layout: 'app' })

// Daily practice: a short set of drills drawn from every course, ordered by a
// spaced-repetition schedule. Answers come first, the explanation after — the
// point is to retrieve and write things yourself, not to read them again.
import { ArrowRight, Dumbbell, Flame, RotateCcw, SkipForward, Unplug } from '@lucide/vue'
import type { Drill } from '~/types/course'

const SET_SIZE = 8
const { data: drills, status, error } = useDrills()
const practice = usePracticeStore()
const { t } = useLanguage()
const { courseTitle, tagLabel } = useCourseLabels()

const mounted = ref(false)
onMounted(() => { mounted.value = true })

const courseFilter = ref<string>('all')
const levelFilter = ref<'all' | 'beginner' | 'intermediate' | 'advanced'>('all')

const courses = computed(() => {
  const seen = new Map<string, string>()
  for (const d of drills.value ?? []) seen.set(d.courseSlug, courseTitle(d.courseSlug, d.courseTitle))
  return [...seen].map(([slug, title]) => ({ slug, title }))
})

const pool = computed(() =>
  (drills.value ?? []).filter(
    (d) =>
      (courseFilter.value === 'all' || d.courseSlug === courseFilter.value) &&
      (levelFilter.value === 'all' || (d.lab.level ?? 'intermediate') === levelFilter.value)
  )
)
const dueCount = computed(() => (mounted.value ? pool.value.filter((d) => practice.seen(d.id) && practice.isDue(d.id)).length : 0))
const freshCount = computed(() => (mounted.value ? pool.value.filter((d) => !practice.seen(d.id)).length : 0))

// ---- session -------------------------------------------------------------
const queue = ref<Drill[]>([])
const index = ref(0)
const running = ref(false)
const finished = ref(false)
const answered = ref(false)
const firstTry = reactive<Record<string, boolean>>({})
const score = computed(() => queue.value.filter((d) => firstTry[d.id]).length)

function buildQueue(): Drill[] {
  const now = Date.now()
  const due = pool.value
    .filter((d) => practice.seen(d.id) && practice.isDue(d.id, now))
    .sort((a, b) => practice.cards[a.id]!.due - practice.cards[b.id]!.due)
  const fresh = pool.value.filter((d) => !practice.seen(d.id))
  // Reviews first (most overdue first), then new drills in course order so a
  // beginner walks the material front to back.
  const picked = [...due, ...fresh].slice(0, SET_SIZE)
  return picked
}

function start() {
  queue.value = buildQueue()
  for (const k of Object.keys(firstTry)) delete firstTry[k]
  index.value = 0
  answered.value = false
  finished.value = false
  running.value = queue.value.length > 0
}

const current = computed(() => queue.value[index.value] ?? null)

function onAttempt(labId: string, pass: boolean) {
  answered.value = true
  // Only the first attempt on a drill counts toward the schedule.
  if (labId in firstTry) return
  firstTry[labId] = pass
  practice.record(labId, pass)
}

function next() {
  answered.value = false
  if (index.value + 1 >= queue.value.length) {
    finished.value = true
    running.value = false
  } else {
    index.value += 1
  }
}

function stop() {
  running.value = false
  finished.value = false
}

// ---- rusty topics --------------------------------------------------------
const rusty = computed(() => {
  if (!mounted.value) return []
  const groups = new Map<string, { label: string; due: number; missed: number }>()
  for (const d of drills.value ?? []) {
    const card = practice.cards[d.id]
    if (!card) continue
    const key = `${d.courseSlug}|${d.section ?? d.lessonTitle}`
    const g = groups.get(key) ?? { label: `${courseTitle(d.courseSlug, d.courseTitle)} · ${d.section ?? d.lessonTitle}`, due: 0, missed: 0 }
    if (practice.isDue(d.id)) g.due += 1
    g.missed += card.lapses
    groups.set(key, g)
  }
  return [...groups.values()].filter((g) => g.due > 0 || g.missed > 0).sort((a, b) => b.due - a.due || b.missed - a.missed).slice(0, 6)
})

watch([courseFilter, levelFilter], () => stop())
</script>

<template>
  <div class="mx-auto max-w-5xl px-5 py-10 sm:px-10 sm:py-16">
    <!-- Header + today's numbers -->
    <header>
      <p class="eyebrow text-muted">{{ t('practice.title') }}</p>
      <h1 class="mt-3 text-balance text-[clamp(28px,5vw,40px)] font-extrabold leading-[1.1]" style="letter-spacing: -0.02em">{{ t('practice.title') }}</h1>
      <p class="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">{{ t('practice.subtitle') }}</p>

      <dl v-if="mounted" class="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-5">
        <div v-for="stat in [
          { k: 'streak', v: practice.streak, flame: true },
          { k: 'today', v: practice.todayCount, flame: false },
          { k: 'due', v: dueCount, flame: false },
          { k: 'fresh', v: freshCount, flame: false }
        ]" :key="stat.k" class="card px-5 py-5">
          <dt class="text-label font-bold uppercase tracking-wider text-muted">{{ t(`practice.${stat.k}`) }}</dt>
          <dd class="mt-3 flex items-center gap-2 text-[30px] font-extrabold leading-none tabular-nums">
            <Flame v-if="stat.flame" :size="22" :stroke-width="2" aria-hidden="true" />{{ stat.v }}
          </dd>
        </div>
      </dl>
    </header>

    <UiState v-if="status === 'pending'" class="mt-10" :icon="Dumbbell" :title="t('practice.title')" body="…" />
    <UiState v-else-if="error" class="mt-10" tone="error" :icon="Unplug" :title="t('courses.cantReach')" :body="t('practice.loadError')" />

    <template v-else>
      <!-- Running a drill: one focused column -->
      <section v-if="running && current" class="mx-auto mt-10 max-w-3xl space-y-6">
        <div class="space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <p class="flex flex-wrap items-center gap-3 text-ui">
              <UiTag :tone="practice.seen(current.id) ? 'action' : 'done'">{{ practice.seen(current.id) ? t('practice.dueLabel') : t('practice.newLabel') }}</UiTag>
              <span class="font-bold">{{ courseTitle(current.courseSlug, current.courseTitle) }}</span>
              <span class="text-muted">· {{ current.section ?? current.lessonTitle }}</span>
            </p>
            <span class="text-label font-bold tabular-nums text-muted">{{ t('practice.progress', { current: index + 1, total: queue.length }) }}</span>
          </div>
          <UiProgress :value="Math.round((index / queue.length) * 100)" :label="t('practice.title')" />
        </div>

        <CodeLab :key="current.id" :labs="[current.lab]" @attempt="onAttempt" />

        <div class="flex flex-wrap items-center gap-4 pt-2">
          <UiButton v-if="answered" variant="primary" size="lg" @click="next">
            {{ index + 1 >= queue.length ? t('practice.finish') : t('practice.next') }}
            <ArrowRight :size="14" :stroke-width="2" aria-hidden="true" />
          </UiButton>
          <UiButton v-else variant="quiet" @click="next">
            <SkipForward :size="14" :stroke-width="2" aria-hidden="true" />
            {{ t('practice.skip') }}
          </UiButton>
          <UiButton variant="quiet" :to="`/courses/${current.lessonId}`">{{ t('practice.reviewLesson') }}</UiButton>
          <UiButton variant="quiet" class="sm:ml-auto" @click="stop"><RotateCcw :size="14" :stroke-width="2" aria-hidden="true" />{{ t('common.close') }}</UiButton>
        </div>
      </section>

      <!-- Setup: session card + rusty topics side by side -->
      <div v-else class="mt-10 grid items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-8">
        <section class="sheet space-y-8 p-6 sm:p-9">
          <div v-if="finished" class="rounded-xl border border-edge bg-done p-5">
            <p class="font-extrabold">{{ t('practice.summaryTitle') }}</p>
            <p class="mt-2 text-ui">{{ t('practice.summaryBody', { correct: score, total: queue.length }) }}</p>
          </div>

          <div class="space-y-3">
            <label for="practice-course" class="eyebrow block text-[12px] text-muted">{{ t('practice.course') }}</label>
            <select
              id="practice-course"
              v-model="courseFilter"
              class="h-12 w-full cursor-pointer rounded-xl border border-edge bg-raised px-4 text-[14px] font-semibold text-ink outline-none focus-visible:shadow-pop"
            >
              <option value="all">{{ t('practice.allCourses') }}</option>
              <option v-for="c in courses" :key="c.slug" :value="c.slug">{{ c.title }}</option>
            </select>
          </div>

          <div class="space-y-3">
            <p class="eyebrow text-[12px] text-muted">{{ t('practice.level') }}</p>
            <div class="flex flex-wrap gap-3" role="group" :aria-label="t('practice.level')">
              <button v-for="l in (['all', 'beginner', 'intermediate', 'advanced'] as const)" :key="l" type="button" class="nav-tab !h-10" :class="{ 'nav-tab-active': levelFilter === l }" :aria-pressed="levelFilter === l" @click="levelFilter = l">
                {{ l === 'all' ? t('practice.allLevels') : t(`practice.${l}`) }}
              </button>
            </div>
          </div>

          <div class="space-y-4 border-t border-line pt-8">
            <p class="text-ui leading-relaxed text-muted">{{ t('practice.modeHint') }}</p>
            <UiButton variant="primary" size="lg" :disabled="!pool.length || (!dueCount && !freshCount)" @click="start">
              <Dumbbell :size="16" :stroke-width="2" aria-hidden="true" />
              {{ finished ? t('practice.startMore') : t('practice.start') }}
              <span class="text-label opacity-70">· {{ t('practice.size', { n: Math.min(SET_SIZE, dueCount + freshCount) }) }}</span>
            </UiButton>
          </div>

          <UiState v-if="!pool.length" :icon="Dumbbell" :title="t('practice.nothingTitle')" :body="t('practice.nothingBody')" />
        </section>

        <section class="card p-6 sm:p-8">
          <h2 class="text-[16px] font-extrabold">{{ t('practice.rustyTitle') }}</h2>
          <p v-if="!rusty.length" class="mt-4 text-ui leading-relaxed text-muted">{{ t('practice.rustyEmpty') }}</p>
          <ul v-else class="mt-5 space-y-3">
            <li v-for="g in rusty" :key="g.label" class="space-y-2.5 rounded-xl border border-line bg-raised p-4 text-ui">
              <p class="min-w-0 break-words font-semibold leading-snug">{{ g.label }}</p>
              <p class="flex flex-wrap gap-2">
                <UiTag v-if="g.due" tone="action">{{ t('practice.overdue', { n: g.due }) }}</UiTag>
                <UiTag v-if="g.missed" tone="tutor">{{ t('practice.missed', { n: g.missed }) }}</UiTag>
              </p>
            </li>
          </ul>
        </section>
      </div>
    </template>
  </div>
</template>
