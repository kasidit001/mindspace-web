<script setup lang="ts">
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
  <div class="mx-auto max-w-4xl px-4 py-6 sm:px-8 sm:py-10">
    <header class="sheet p-5 sm:p-8">
      <p class="eyebrow">{{ t('practice.title') }}</p>
      <h1 class="mt-2 text-balance text-title font-extrabold">{{ t('practice.title') }}</h1>
      <p class="mt-2 max-w-2xl text-ui text-muted">{{ t('practice.subtitle') }}</p>

      <dl v-if="mounted" class="mt-5 flex flex-wrap gap-x-8 gap-y-3 text-ui">
        <div>
          <dt class="text-label font-bold uppercase tracking-wider text-muted">{{ t('practice.streak') }}</dt>
          <dd class="flex items-center gap-1.5 text-title font-extrabold tabular-nums"><Flame :size="18" :stroke-width="2" aria-hidden="true" />{{ practice.streak }}</dd>
        </div>
        <div>
          <dt class="text-label font-bold uppercase tracking-wider text-muted">{{ t('practice.today') }}</dt>
          <dd class="text-title font-extrabold tabular-nums">{{ practice.todayCount }}</dd>
        </div>
        <div>
          <dt class="text-label font-bold uppercase tracking-wider text-muted">{{ t('practice.due') }}</dt>
          <dd class="text-title font-extrabold tabular-nums">{{ dueCount }}</dd>
        </div>
        <div>
          <dt class="text-label font-bold uppercase tracking-wider text-muted">{{ t('practice.fresh') }}</dt>
          <dd class="text-title font-extrabold tabular-nums">{{ freshCount }}</dd>
        </div>
      </dl>
    </header>

    <UiState v-if="status === 'pending'" class="mt-5" :icon="Dumbbell" :title="t('practice.title')" body="…" />
    <UiState v-else-if="error" class="mt-5" tone="error" :icon="Unplug" :title="t('courses.cantReach')" :body="t('practice.loadError')" />

    <template v-else>
      <!-- Filters -->
      <section v-if="!running" class="sheet mt-5 space-y-4 p-5">
        <div class="flex flex-wrap items-center gap-2" role="group" :aria-label="t('practice.course')">
          <button type="button" class="nav-tab" :class="{ 'nav-tab-active': courseFilter === 'all' }" :aria-pressed="courseFilter === 'all'" @click="courseFilter = 'all'">{{ t('practice.allCourses') }}</button>
          <button v-for="c in courses" :key="c.slug" type="button" class="nav-tab" :class="{ 'nav-tab-active': courseFilter === c.slug }" :aria-pressed="courseFilter === c.slug" @click="courseFilter = c.slug">{{ c.title }}</button>
        </div>
        <div class="flex flex-wrap items-center gap-2" role="group" :aria-label="t('practice.level')">
          <span class="text-label font-bold uppercase tracking-wider text-muted">{{ t('practice.level') }}</span>
          <button v-for="l in (['all', 'beginner', 'intermediate', 'advanced'] as const)" :key="l" type="button" class="nav-tab" :class="{ 'nav-tab-active': levelFilter === l }" :aria-pressed="levelFilter === l" @click="levelFilter = l">
            {{ l === 'all' ? t('practice.allLevels') : t(`practice.${l}`) }}
          </button>
        </div>
        <p class="text-label text-muted">{{ t('practice.modeHint') }}</p>

        <div v-if="finished" class="rounded-lg border border-edge bg-done p-4">
          <p class="font-extrabold">{{ t('practice.summaryTitle') }}</p>
          <p class="mt-1 text-ui">{{ t('practice.summaryBody', { correct: score, total: queue.length }) }}</p>
        </div>

        <UiButton variant="primary" size="lg" :disabled="!pool.length || (!dueCount && !freshCount)" @click="start">
          <Dumbbell :size="16" :stroke-width="2" aria-hidden="true" />
          {{ finished ? t('practice.startMore') : t('practice.start') }}
          <span class="text-label opacity-70">· {{ t('practice.size', { n: Math.min(SET_SIZE, dueCount + freshCount) }) }}</span>
        </UiButton>
      </section>

      <!-- Running a drill -->
      <section v-else-if="current" class="mt-5 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <p class="flex flex-wrap items-center gap-2 text-ui">
            <UiTag :tone="practice.seen(current.id) ? 'action' : 'done'">{{ practice.seen(current.id) ? t('practice.dueLabel') : t('practice.newLabel') }}</UiTag>
            <span class="font-bold">{{ courseTitle(current.courseSlug, current.courseTitle) }}</span>
            <span class="text-muted">· {{ current.section ?? current.lessonTitle }}</span>
          </p>
          <span class="text-label font-bold tabular-nums text-muted">{{ t('practice.progress', { current: index + 1, total: queue.length }) }}</span>
        </div>
        <UiProgress :value="Math.round((index / queue.length) * 100)" :label="t('practice.title')" />

        <CodeLab :key="current.id" :labs="[current.lab]" @attempt="onAttempt" />

        <div class="flex flex-wrap items-center gap-3">
          <UiButton v-if="answered" variant="primary" @click="next">
            {{ index + 1 >= queue.length ? t('practice.finish') : t('practice.next') }}
            <ArrowRight :size="14" :stroke-width="2" aria-hidden="true" />
          </UiButton>
          <UiButton v-else variant="quiet" @click="next">
            <SkipForward :size="14" :stroke-width="2" aria-hidden="true" />
            {{ t('practice.skip') }}
          </UiButton>
          <UiButton variant="quiet" :to="`/courses/${current.lessonId}`">{{ t('practice.reviewLesson') }}</UiButton>
          <UiButton variant="quiet" @click="stop"><RotateCcw :size="14" :stroke-width="2" aria-hidden="true" />{{ t('common.close') }}</UiButton>
        </div>
      </section>

      <UiState v-if="!running && !pool.length" class="sheet mt-5" :icon="Dumbbell" :title="t('practice.nothingTitle')" :body="t('practice.nothingBody')" />

      <!-- Rusty topics -->
      <section v-if="!running" class="sheet mt-5 p-5">
        <h2 class="font-extrabold">{{ t('practice.rustyTitle') }}</h2>
        <p v-if="!rusty.length" class="mt-2 text-ui text-muted">{{ t('practice.rustyEmpty') }}</p>
        <ul v-else class="mt-3 divide-y divide-line">
          <li v-for="g in rusty" :key="g.label" class="flex flex-wrap items-center justify-between gap-2 py-2 text-ui">
            <span class="min-w-0 break-words">{{ g.label }}</span>
            <span class="flex gap-2">
              <UiTag v-if="g.due" tone="action">{{ t('practice.overdue', { n: g.due }) }}</UiTag>
              <UiTag v-if="g.missed" tone="tutor">{{ t('practice.missed', { n: g.missed }) }}</UiTag>
            </span>
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>
