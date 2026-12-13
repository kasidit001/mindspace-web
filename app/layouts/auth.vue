<script setup lang="ts">
import { ArrowRight, BookOpenCheck, Check, NotebookPen, RefreshCw, Sparkles, TerminalSquare } from '@lucide/vue'
import type { TechId } from '~/utils/courseTech'

// Sign-in and sign-up frame. Wide screens get a brand panel with real catalog numbers and a
// few real courses beside the form (the DataCamp pattern: show the product before the form);
// narrow screens get the form alone. Pages put only their card and footer link in the slot.
const { t } = useLanguage()
const { courseTitle } = useCourseLabels()
const { data: courses } = useCourses()
const { data: drills } = useDrills()

const points = [
  { icon: BookOpenCheck, title: 'auth.aside.p1Title', body: 'auth.aside.p1Body' },
  { icon: TerminalSquare, title: 'auth.aside.p2Title', body: 'auth.aside.p2Body' },
  { icon: Sparkles, title: 'auth.aside.p3Title', body: 'auth.aside.p3Body' }
] as const

const perks = [
  { icon: RefreshCw, key: 'auth.aside.perkSync' },
  { icon: NotebookPen, key: 'auth.aside.perkNotes' },
  { icon: Check, key: 'auth.aside.perkResume' }
] as const

const stats = computed(() => [
  { key: 'c', value: courses.value?.length ?? 0, label: 'home.statCourses' },
  { key: 'l', value: (courses.value ?? []).reduce((sum, c) => sum + c.lessons.length, 0), label: 'home.statLessons' },
  { key: 'd', value: drills.value?.length ?? 0, label: 'home.statDrills' }
])

const levelRank = { Beginner: 1, Intermediate: 2, Advanced: 3 } as const
const levelKey = { Beginner: 'courses.levelBeginner', Intermediate: 'courses.levelIntermediate', Advanced: 'courses.levelAdvanced' } as const

// Three real courses with different technologies, so the preview reads as a catalog, not one topic.
const featured = computed(() => {
  const seen = new Set<TechId>()
  const out: Array<{ slug: string; title: string; tech: TechId; lessons: number; rank: 1 | 2 | 3; level: string }> = []
  for (const c of courses.value ?? []) {
    const tech = getCourseTech(c)
    if (seen.has(tech) || !c.lessons.length) continue
    seen.add(tech)
    const level = getCourseLevel(c)
    out.push({ slug: c.slug, title: courseTitle(c.slug, c.title), tech, lessons: c.lessons.length, rank: levelRank[level], level: t(levelKey[level]) })
    if (out.length === 3) break
  }
  return out
})
</script>

<template>
  <div class="auth-split">
    <aside class="auth-aside">
      <NuxtLink to="/" class="w-fit rounded-lg" :aria-label="t('auth.aside.home')"><AppLogo /></NuxtLink>

      <div class="my-8 space-y-7">
        <div>
          <p class="t-overline text-action-ink">{{ t('auth.aside.eyebrow') }}</p>
          <h2 class="h-page mt-3 max-w-[20ch]">{{ t('auth.aside.headline') }}</h2>
          <p class="t-lede mt-3 max-w-[46ch]">{{ t('auth.aside.lede') }}</p>
        </div>

        <dl v-if="stats.some((s) => s.value)" class="auth-stats">
          <div v-for="s in stats" :key="s.key">
            <dt class="t-caption">{{ t(s.label) }}</dt>
            <dd class="text-2xl font-extrabold tabular-nums">{{ s.value }}</dd>
          </div>
        </dl>

        <div v-if="featured.length">
          <p class="t-overline text-muted">{{ t('auth.aside.popular') }}</p>
          <ul class="mt-3 space-y-2.5">
            <li v-for="c in featured" :key="c.slug">
              <NuxtLink :to="`/course/${c.slug}`" class="auth-course">
                <TechLogo :tech="c.tech" :size="36" :rounded="false" class="!rounded-full" />
                <span class="min-w-0 flex-1">
                  <span class="block truncate text-ui font-extrabold">{{ c.title }}</span>
                  <span class="mt-0.5 flex items-center gap-2 text-label text-muted">
                    <span class="level-bars" aria-hidden="true"><i v-for="n in 3" :key="n" :class="{ on: n <= c.rank }" /></span>
                    {{ c.level }} · {{ c.lessons }} {{ t(c.lessons === 1 ? 'common.lesson' : 'common.lessons') }}
                  </span>
                </span>
                <ArrowRight :size="16" :stroke-width="2" class="shrink-0 text-muted" aria-hidden="true" />
              </NuxtLink>
            </li>
          </ul>
        </div>

        <ul class="space-y-4">
          <li v-for="p in points" :key="p.title" class="flex gap-4">
            <span class="grid size-9 shrink-0 place-items-center rounded-lg border border-line bg-card text-action-ink">
              <component :is="p.icon" :size="17" :stroke-width="2" aria-hidden="true" />
            </span>
            <span>
              <span class="block text-ui font-extrabold">{{ t(p.title) }}</span>
              <span class="t-caption mt-0.5 block max-w-[42ch] leading-relaxed">{{ t(p.body) }}</span>
            </span>
          </li>
        </ul>
      </div>

      <div class="space-y-3">
        <ul class="flex flex-wrap gap-x-5 gap-y-1.5">
          <li v-for="p in perks" :key="p.key" class="flex items-center gap-1.5 text-label font-bold text-ink-2">
            <component :is="p.icon" :size="13" :stroke-width="2.5" class="text-done-ink" aria-hidden="true" />{{ t(p.key) }}
          </li>
        </ul>
        <p class="t-caption">{{ t('auth.aside.footer') }}</p>
      </div>
    </aside>

    <main id="main-content" tabindex="-1" class="flex focus:outline-none">
      <div class="auth-panel reveal">
        <NuxtLink to="/" class="mb-8 flex justify-center rounded-lg desk:hidden" :aria-label="t('auth.aside.home')"><AppLogo /></NuxtLink>
        <slot />
        <p class="mt-8 border-t border-line pt-5 text-center text-sm text-muted">
          {{ t('auth.guestPrompt') }}
          <NuxtLink to="/practice" class="font-bold text-action-ink hover:underline">{{ t('auth.guestLink') }}</NuxtLink>
        </p>
      </div>
    </main>
  </div>
</template>
