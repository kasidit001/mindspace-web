<script setup lang="ts">
// One roadmap: a central spine of stages, with lessons branching off to
// alternating sides, like roadmap.sh. A lesson opens a side panel with its
// status and a link, never a dead end.
import { Check, ChevronLeft, Circle, Clock, FileText, Unplug } from '@lucide/vue'
import type { LessonSummary } from '~/types/course'
import { getCourseTech } from '~/utils/courseTech'

const route = useRoute()
const { data: courses, status, error } = useCourses()
const progress = useProgressStore()
const { t, lang } = useLanguage()
const { courseTitle, tagLabel } = useCourseLabels()

const course = computed(() => courses.value?.find((c) => c.slug === route.params.slug) ?? null)
const lessons = computed(() => [...(course.value?.lessons ?? [])].sort((a, b) => a.order - b.order))
const doneCount = computed(() => lessons.value.filter((l) => progress.isCompleted(l.id)).length)
const pct = computed(() => (lessons.value.length ? Math.round((doneCount.value / lessons.value.length) * 100) : 0))
const nextId = computed(() => lessons.value.find((l) => !progress.isCompleted(l.id))?.id ?? null)

type State = 'done' | 'next' | 'todo'
const stateOf = (l: LessonSummary): State => (progress.isCompleted(l.id) ? 'done' : l.id === nextId.value ? 'next' : 'todo')
const label = (l: LessonSummary) => pickLocalized(l.titleEn, l.titleTh, lang.value)

// Stages: the course's own sections when it has them, else parts of four.
const stages = computed(() => {
  const list = lessons.value
  const out: { title: string; items: LessonSummary[] }[] = []
  if (list.some((l) => l.sectionEn)) {
    for (const l of list) {
      const name = l.sectionEn ? pickLocalized(l.sectionEn, l.sectionTh, lang.value) : t('map.stageStart')
      const last = out[out.length - 1]
      if (last && last.title === name) last.items.push(l)
      else out.push({ title: name, items: [l] })
    }
  } else {
    for (let i = 0; i < list.length; i += 4) out.push({ title: t('map.stagePart', { n: i / 4 + 1 }), items: list.slice(i, i + 4) })
  }
  return out
})
const stageDone = (s: { items: LessonSummary[] }) => s.items.filter((l) => progress.isCompleted(l.id)).length

const open = ref(false)
const selected = ref<LessonSummary | null>(null)
function pick(l: LessonSummary) { selected.value = l; open.value = true }
</script>

<template>
  <div class="mx-auto w-full max-w-5xl px-5 pb-24 pt-6 sm:pt-8">
    <NuxtLink to="/map" class="inline-flex items-center gap-1 text-sm text-muted hover:text-ink"><ChevronLeft :size="16" :stroke-width="2" aria-hidden="true" />{{ t('map.back') }}</NuxtLink>

    <div v-if="status === 'pending'" class="mt-8 h-40 animate-pulse rounded-lg bg-card" />

    <div v-else-if="error || !course" class="flex flex-col items-center py-24 text-center">
      <Unplug :size="32" :stroke-width="1.75" class="text-problem-ink" aria-hidden="true" />
      <p class="mt-3 font-medium">{{ error ? t('map.loadError') : t('map.notFound') }}</p>
      <NuxtLink to="/map" class="btn btn-secondary btn-md mt-4">{{ t('map.back') }}</NuxtLink>
    </div>

    <template v-else>
      <header class="mt-6 flex flex-wrap items-start justify-between gap-4">
        <div class="flex min-w-0 items-center gap-4">
          <TechLogo :tech="getCourseTech(course)" :size="52" />
          <div class="min-w-0">
            <h1 class="text-[clamp(1.75rem,4.5vw,2.75rem)] font-extrabold leading-tight tracking-tight">{{ courseTitle(course.slug, course.title) }}</h1>
            <p v-if="course.descriptionEn" class="mt-1 max-w-xl text-sm text-muted">{{ pickLocalized(course.descriptionEn, course.descriptionTh, lang) }}</p>
          </div>
        </div>
        <NuxtLink v-if="nextId" :to="`/courses/${nextId}`" class="btn btn-primary btn-lg">{{ doneCount ? t('map.resume') : t('map.start') }}</NuxtLink>
      </header>

      <div class="mt-6 rounded-lg border border-line bg-card px-4 py-3">
        <div class="flex items-center justify-between text-sm">
          <span class="font-medium">{{ t('map.progress', { done: doneCount, total: lessons.length }) }}</span>
          <span class="font-mono text-muted">{{ pct }}%</span>
        </div>
        <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-line"><div class="h-full rounded-full bg-action transition-all duration-700" :style="{ width: pct + '%' }" /></div>
        <ul class="mt-3 flex list-none flex-wrap gap-x-5 gap-y-1 p-0 text-xs text-muted">
          <li class="inline-flex items-center gap-1.5"><i class="dot dot-done" />{{ t('map.legendDone') }}</li>
          <li class="inline-flex items-center gap-1.5"><i class="dot dot-next" />{{ t('map.legendNext') }}</li>
          <li class="inline-flex items-center gap-1.5"><i class="dot dot-todo" />{{ t('map.legendUpcoming') }}</li>
        </ul>
      </div>

      <div class="spine mt-12">
        <section v-for="(s, si) in stages" :key="si" class="stage">
          <div class="stage-node" :style="{ '--rows': s.items.length }">
            <span class="font-mono text-[11px] uppercase tracking-wider text-muted">{{ String(si + 1).padStart(2, '0') }} · {{ stageDone(s) }}/{{ s.items.length }}</span>
            <span class="mt-0.5 block text-base font-bold leading-snug">{{ s.title }}</span>
          </div>
          <button v-for="(l, li) in s.items" :key="l.id" type="button" class="topic" :class="[li % 2 ? 'topic-r' : 'topic-l', 'is-' + stateOf(l)]" @click="pick(l)">
            <span class="topic-ico" aria-hidden="true">
              <Check v-if="stateOf(l) === 'done'" :size="13" :stroke-width="3" />
              <Circle v-else :size="11" :stroke-width="2.5" />
            </span>
            <span class="min-w-0 flex-1 text-left text-sm font-medium leading-snug">{{ label(l) }}</span>
            <span v-if="stateOf(l) === 'next'" class="pill">{{ t('map.legendNext') }}</span>
          </button>
        </section>
      </div>
    </template>

    <UiDrawer v-model="open" :title="selected ? label(selected) : ''">
      <div v-if="selected && course" class="space-y-5">
        <p class="text-sm text-muted">{{ courseTitle(course.slug, course.title) }}</p>
        <ul class="flex list-none flex-wrap gap-2 p-0 text-xs">
          <li class="inline-flex items-center gap-1.5 rounded-md border border-line px-2 py-1"><Clock :size="12" :stroke-width="2" aria-hidden="true" />{{ t('map.minutes', { n: selected.readingMinutes || 1 }) }}</li>
          <li class="inline-flex items-center gap-1.5 rounded-md border border-line px-2 py-1"><FileText :size="12" :stroke-width="2" aria-hidden="true" />{{ t(`dashboard.contentType.${selected.contentType}`) }}</li>
          <li class="inline-flex items-center gap-1.5 rounded-md border px-2 py-1" :class="stateOf(selected) === 'done' ? 'border-transparent bg-done text-done-ink' : 'border-line text-muted'"><Check v-if="stateOf(selected) === 'done'" :size="12" :stroke-width="3" aria-hidden="true" />{{ stateOf(selected) === 'done' ? t('map.legendDone') : t('map.notDone') }}</li>
        </ul>
        <div class="flex flex-wrap gap-2">
          <NuxtLink :to="`/courses/${selected.id}`" class="btn btn-primary btn-md">{{ stateOf(selected) === 'done' ? t('map.review') : t('map.open') }}</NuxtLink>
          <button v-if="stateOf(selected) !== 'done'" type="button" class="btn btn-secondary btn-md" @click="progress.markCompleted(selected.id)">{{ t('map.markDone') }}</button>
        </div>
      </div>
    </UiDrawer>
  </div>
</template>

<style scoped>
.dot { display: inline-block; width: 0.65rem; height: 0.65rem; border-radius: 9999px; }
.dot-done { background: rgb(var(--done-ink)); }
.dot-next { background: rgb(var(--action)); }
.dot-todo { border: 1.5px solid rgb(var(--muted-2)); }

/* The spine runs down the middle; each stage is a 3-column grid. */
.spine { position: relative; display: grid; gap: 3.5rem; }
.spine::before { content: ''; position: absolute; top: -1.5rem; bottom: 0; left: 50%; border-left: 2px dashed rgb(var(--line-strong)); transform: translateX(-1px); }
.stage { position: relative; display: grid; grid-template-columns: 1fr minmax(11rem, 15rem) 1fr; column-gap: 3rem; row-gap: 0.75rem; align-items: center; }
.stage-node { grid-column: 2; grid-row: 1 / span var(--rows); align-self: center; z-index: 1; padding: 0.75rem 1rem; text-align: center; border: 1.5px solid rgb(var(--action)); border-radius: 10px; background: rgb(var(--paper)); box-shadow: 0 0 0 5px rgb(var(--paper)), 0 10px 30px -14px rgb(var(--action) / 0.6); }

.topic { position: relative; display: flex; align-items: center; gap: 0.6rem; padding: 0.7rem 0.85rem; border: 1px solid rgb(var(--line-strong)); border-radius: 8px; background: rgb(var(--card)); color: rgb(var(--ink)); transition: border-color 0.15s, background-color 0.15s, transform 0.15s; }
.topic:hover { border-color: rgb(var(--action)); background: rgb(var(--raised)); transform: translateY(-1px); }
.topic-l { grid-column: 1; }
.topic-r { grid-column: 3; }
/* connector stub to the spine */
.topic::after { content: ''; position: absolute; top: 50%; width: 3rem; border-top: 2px dashed rgb(var(--line-strong)); }
.topic-l::after { left: 100%; }
.topic-r::after { right: 100%; }
.topic-ico { display: grid; place-items: center; width: 1.35rem; height: 1.35rem; flex-shrink: 0; border-radius: 9999px; border: 1.5px solid rgb(var(--muted-2)); color: transparent; }
.is-done { background: rgb(var(--done) / 0.55); border-color: rgb(var(--done-ink) / 0.5); }
.is-done .topic-ico { background: rgb(var(--done-ink)); border-color: rgb(var(--done-ink)); color: rgb(var(--paper)); }
.is-done::after, .is-next::after { border-top-color: rgb(var(--action)); }
.is-next { border-color: rgb(var(--action)); background: rgb(var(--action) / 0.1); box-shadow: 0 8px 24px -14px rgb(var(--action) / 0.8); }
.is-next .topic-ico { border-color: rgb(var(--action)); color: rgb(var(--action)); }
.is-todo { color: rgb(var(--ink-2)); }
.pill { flex-shrink: 0; padding: 0.1rem 0.45rem; border-radius: 6px; background: rgb(var(--action)); color: #fff; font-size: 0.6875rem; font-weight: 700; }

/* Narrow screens: spine on the left, everything in one column. */
@media (max-width: 767px) {
  .spine::before { left: 0.75rem; transform: none; }
  .stage { grid-template-columns: 1fr; padding-left: 2.25rem; column-gap: 0; }
  .stage-node { grid-column: 1; grid-row: auto; text-align: left; box-shadow: none; }
  .topic-l, .topic-r { grid-column: 1; }
  .topic::after { left: auto; right: 100%; width: 1.5rem; }
  .topic-l::after { right: 100%; left: auto; }
}
@media (prefers-reduced-motion: reduce) { .topic { transition: none; } .topic:hover { transform: none; } }
</style>
