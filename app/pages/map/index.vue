<script setup lang="ts">
definePageMeta({ layout: 'app' })

// Roadmap index, laid out like roadmap.sh: a title, level tabs, then grouped
// grids of plain cards. Every course is a roadmap; progress comes from the
// same store the sidebar uses.
import { ArrowRight, Check, RefreshCw, Unplug } from '@lucide/vue'
import type { Course } from '~/types/course'
import { getCourseTech } from '~/utils/courseTech'
import { getCourseLevel, type CourseLevel } from '~/utils/courseLevel'

const { data: courses, status, error, refresh, pending } = useCourses()
const progress = useProgressStore()
const { t } = useLanguage()
const { courseTitle, tagLabel } = useCourseLabels()

const LEVELS: CourseLevel[] = ['Beginner', 'Intermediate', 'Advanced']
const levelKey: Record<CourseLevel, string> = { Beginner: 'landing.filterBeginner', Intermediate: 'landing.filterIntermediate', Advanced: 'landing.filterAdvanced' }
const tab = ref<'All' | CourseLevel>('All')

const stats = (c: Course) => {
  const total = c.lessons.length
  const done = c.lessons.filter((l) => progress.isCompleted(l.id)).length
  return { total, done, pct: total ? Math.round((done / total) * 100) : 0 }
}

const groups = computed(() =>
  LEVELS
    .filter((lv) => tab.value === 'All' || tab.value === lv)
    .map((lv) => ({ level: lv, items: (courses.value ?? []).filter((c) => getCourseLevel(c) === lv) }))
    .filter((g) => g.items.length)
)

// "Continue" card: the started-but-unfinished roadmap with the most progress.
const resume = computed(() => {
  const started = (courses.value ?? [])
    .map((c) => ({ c, s: stats(c) }))
    .filter((x) => x.s.done > 0 && x.s.done < x.s.total)
    .sort((a, b) => b.s.pct - a.s.pct)[0]
  return started ?? null
})
const tabs = computed(() => [{ id: 'All' as const, label: t('landing.filterAll') }, ...LEVELS.map((l) => ({ id: l, label: t(levelKey[l]) }))])
</script>

<template>
  <div class="mx-auto w-full max-w-5xl px-5 pb-20 pt-8 sm:pt-12">
    <h1 class="roadmaps-title text-[clamp(2rem,5vw,3rem)] font-extrabold leading-tight tracking-tight">{{ t('map.title') }}</h1>
    <p class="mt-2 max-w-xl text-base text-muted">{{ t('map.subtitle') }}</p>

    <div class="mt-8 flex gap-6 border-b border-line" role="tablist" :aria-label="t('landing.filterLabel')">
      <button v-for="x in tabs" :key="x.id" type="button" role="tab" :aria-selected="tab === x.id" class="tab" @click="tab = x.id">{{ x.label }}</button>
    </div>

    <div v-if="status === 'pending'" class="grid gap-3 pt-8 sm:grid-cols-2 lg:grid-cols-3">
      <div v-for="n in 9" :key="n" class="h-[72px] animate-pulse rounded-lg border border-line bg-card" />
    </div>

    <div v-else-if="error" class="flex flex-col items-center py-20 text-center">
      <Unplug :size="32" :stroke-width="1.75" class="text-problem-ink" aria-hidden="true" />
      <p class="mt-3 font-medium">{{ t('map.loadError') }}</p>
      <button type="button" class="btn btn-secondary btn-md mt-4" :disabled="pending" @click="refresh()"><RefreshCw :size="14" :stroke-width="1.75" />{{ t('sidebar.reconnect') }}</button>
    </div>

    <p v-else-if="!courses?.length" class="py-20 text-center text-sm text-muted">{{ t('map.noCourses') }}</p>

    <template v-else>
      <section v-for="(g, gi) in groups" :key="g.level" class="pt-8">
        <div class="mb-3 flex items-baseline justify-between">
          <h2 class="text-sm font-semibold">{{ t(levelKey[g.level]) }}</h2>
          <span class="font-mono text-xs text-muted">{{ g.items.length }}</span>
        </div>
        <ul class="grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
          <li v-if="gi === 0 && resume && tab === 'All'">
            <NuxtLink :to="`/map/${resume.c.slug}`" class="resume flex h-full min-h-[72px] items-center gap-3 rounded-lg px-4 py-3 text-white">
              <span class="min-w-0 flex-1">
                <span class="block text-[11px] font-semibold uppercase tracking-wider opacity-80">{{ t('map.continue') }}</span>
                <span class="block truncate text-sm font-bold">{{ courseTitle(resume.c.slug, resume.c.title) }}</span>
              </span>
              <span class="font-mono text-xs">{{ resume.s.pct }}%</span>
              <ArrowRight :size="16" :stroke-width="2.25" aria-hidden="true" />
            </NuxtLink>
          </li>
          <li v-for="c in g.items" :key="c.id">
            <NuxtLink :to="`/map/${c.slug}`" class="card-rm group flex h-full min-h-[72px] flex-col justify-between gap-2.5 rounded-lg px-3 py-3">
              <span class="flex items-center gap-2.5">
                <TechLogo :tech="getCourseTech(c)" :size="28" />
                <span class="min-w-0 flex-1 truncate text-sm font-medium">{{ courseTitle(c.slug, c.title) }}</span>
                <span v-if="stats(c).pct === 100" class="grid size-5 place-items-center rounded-full bg-done text-done-ink"><Check :size="12" :stroke-width="3" aria-hidden="true" /></span>
              </span>
              <span class="flex items-center gap-2">
                <span class="h-1 flex-1 overflow-hidden rounded-full bg-line"><span class="block h-full rounded-full bg-action" :style="{ width: stats(c).pct + '%' }" /></span>
                <span class="font-mono text-[11px] text-muted">{{ stats(c).done }}/{{ stats(c).total }}</span>
              </span>
            </NuxtLink>
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>

<style scoped>
.roadmaps-title { background: linear-gradient(90deg, rgb(var(--action-ink)), rgb(var(--ink))); -webkit-background-clip: text; background-clip: text; color: transparent; width: fit-content; }
.tab { position: relative; padding: 0 0 0.75rem; font-size: 0.875rem; color: rgb(var(--muted)); transition: color 0.15s; }
.tab:hover { color: rgb(var(--ink)); }
.tab[aria-selected='true'] { color: rgb(var(--ink)); }
.tab[aria-selected='true']::after { content: ''; position: absolute; inset: auto 0 -1px; height: 2px; background: rgb(var(--action)); }
.card-rm { border: 1px solid rgb(var(--line)); background: rgb(var(--card)); transition: border-color 0.15s, background-color 0.15s, transform 0.15s; }
.card-rm:hover { border-color: rgb(var(--action)); background: rgb(var(--raised)); transform: translateY(-1px); }
.resume { background: linear-gradient(135deg, rgb(var(--action)), rgb(180 60 90)); box-shadow: 0 10px 28px -14px rgb(var(--action) / 0.8); transition: transform 0.15s, filter 0.15s; }
.resume:hover { transform: translateY(-1px); filter: brightness(1.06); }
@media (prefers-reduced-motion: reduce) { .card-rm, .resume { transition: none; } .card-rm:hover, .resume:hover { transform: none; } }
</style>
