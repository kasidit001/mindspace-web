<script setup lang="ts">
definePageMeta({ layout: 'app' })

import { ArrowRight, Check, Clock, FileText, Layers, Tag as TagIcon } from '@lucide/vue'
import type { Course, LessonSummary } from '~/types/course'
import { pickLocalized } from '~/utils/localizedLesson'
import { getCourseTech } from '~/utils/courseTech'
import { getCourseLevel } from '~/utils/courseLevel'
import { CONTENT_TYPE_ICONS } from '~/utils/contentType'

// The course overview: header with the facts, the lessons grouped into chapters (the course's
// own sections, or one chapter when it has none), and a side column. Progress is per browser.
const route = useRoute()
const { data: courses, status } = useCourses()
const progress = useProgressStore()
const { t, lang } = useLanguage()
const { courseTitle, tagLabel } = useCourseLabels()

const mounted = ref(false)
// The server renders this page without the visitor's token, so a draft course (visible to admins only)
// is missing from the list it fetched. Until the browser has restored the session and reloaded the
// list with it, show the loading state instead of "not found", which also keeps the first client
// render identical to the server's.
const { token, syncFromStorage } = useAuth()
const settled = ref(false)
onMounted(async () => {
  mounted.value = true
  await syncFromStorage()
  if (token.value) await refreshNuxtData('courses')
  settled.value = true
})

const course = computed<Course | null>(() => (courses.value ?? []).find((c) => c.slug === route.params.slug) ?? null)
const lessons = computed(() => [...(course.value?.lessons ?? [])].sort((a, b) => a.order - b.order))
const isDone = (l: LessonSummary) => mounted.value && progress.isCompleted(l.id)
const done = computed(() => lessons.value.filter(isDone).length)
const percent = computed(() => (lessons.value.length ? Math.round((done.value / lessons.value.length) * 100) : 0))
const nextLesson = computed(() => lessons.value.find((l) => !isDone(l)) ?? lessons.value[0] ?? null)
const minutes = computed(() => lessons.value.reduce((n, l) => n + (l.readingMinutes ?? 1), 0))
const hours = computed(() => {
  const h = Math.floor(minutes.value / 60)
  const m = minutes.value % 60
  if (h === 0) return t('courses.duration', { minutes: m })
  return m === 0 ? t('courses.durationHoursOnly', { hours: h }) : t('courses.durationHours', { hours: h, minutes: m })
})
const description = computed(() => (course.value ? pickLocalized(course.value.descriptionEn ?? '', course.value.descriptionTh, lang.value) : ''))
const level = computed(() => (course.value ? getCourseLevel(course.value) : 'Beginner'))
const levelRank = computed(() => ({ Beginner: 1, Intermediate: 2, Advanced: 3 })[level.value])

const chapters = computed(() => {
  const groups: { title: string; items: LessonSummary[] }[] = []
  for (const l of lessons.value) {
    const title = pickLocalized(l.sectionEn ?? '', l.sectionTh, lang.value) || t('coursePage.lessons')
    const last = groups[groups.length - 1]
    if (last && last.title === title) last.items.push(l)
    else groups.push({ title, items: [l] })
  }
  return groups
})
const chapterDone = (items: LessonSummary[]) => Math.round((items.filter(isDone).length / items.length) * 100)

useHead(() => ({ title: course.value ? courseTitle(course.value.slug, course.value.title) : t('courses.title') }))
</script>

<template>
  <div class="page">
    <UiState v-if="settled && status !== 'pending' && !course" :icon="Layers" :title="t('coursePage.notFound')" :body="t('coursePage.notFoundBody')">
      <NuxtLink to="/courses" class="btn btn-primary btn-md">{{ t('dashboard.browseCourses') }}</NuxtLink>
    </UiState>

    <UiLoading v-else-if="!course" class="mt-10 justify-center" />

    <template v-else-if="course">
      <section class="card p-6 sm:p-8">
        <p class="cc-eyebrow">{{ t('courses.eyebrow') }}</p>
        <div class="mt-2 flex items-center gap-4">
          <TechLogo :tech="getCourseTech(course)" :size="52" class="!rounded-full" />
          <h1 class="h-page !text-[28px]">{{ courseTitle(course.slug, course.title) }}</h1>
        </div>
        <p class="mt-3 flex items-center gap-2 font-extrabold text-ink">
          <span class="level-bars" aria-hidden="true"><i v-for="n in 3" :key="n" :class="{ on: n <= levelRank }" /></span>{{ t(`courses.level${level}`) }}
        </p>
        <div class="mt-5 flex flex-wrap gap-2">
          <NuxtLink v-if="nextLesson" :to="`/courses/${nextLesson.id}`" class="btn btn-primary btn-md">
            {{ done === 0 ? t('dashboard.start') : done === lessons.length ? t('dashboard.review') : t('dashboard.continue') }}
            <ArrowRight :size="14" :stroke-width="2" aria-hidden="true" />
          </NuxtLink>
        </div>
        <ul class="mt-5 flex flex-wrap gap-2 text-label font-bold text-muted">
          <li class="inline-flex items-center gap-1.5 rounded-md bg-line-soft px-2 py-1"><Clock :size="13" :stroke-width="2" aria-hidden="true" />{{ hours }}</li>
          <li class="inline-flex items-center gap-1.5 rounded-md bg-line-soft px-2 py-1"><FileText :size="13" :stroke-width="2" aria-hidden="true" />{{ lessons.length }} {{ t(lessons.length === 1 ? 'common.lesson' : 'common.lessons') }}</li>
        </ul>
      </section>

      <div class="mt-6 grid gap-6 desk:grid-cols-[minmax(0,1fr)_300px]">
        <div class="flex min-w-0 flex-col gap-4">
          <section v-if="description">
            <h2 class="h-section">{{ t('coursePage.about') }}</h2>
            <p class="t-lede mt-2 !max-w-none">{{ description }}</p>
          </section>

          <section v-for="(chapter, i) in chapters" :key="chapter.title + i" class="card p-5 sm:p-6">
            <div class="flex items-center gap-3">
              <span class="grid size-6 place-items-center rounded-full bg-line-soft text-label font-extrabold">{{ i + 1 }}</span>
              <h3 class="h-section min-w-0 flex-1 truncate !text-[16px]">{{ chapter.title }}</h3>
              <UiProgress class="!w-36 shrink-0 max-sm:!w-20" :value="mounted ? chapterDone(chapter.items) : 0" :label="chapter.title" />
              <span class="w-9 text-right text-label font-bold tabular-nums text-muted">{{ mounted ? chapterDone(chapter.items) : 0 }}%</span>
            </div>
            <ul class="mt-3">
              <li v-for="l in chapter.items" :key="l.id" class="border-t border-line">
                <NuxtLink :to="`/courses/${l.id}`" class="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-raised">
                  <span :class="isDone(l) ? 'text-done-ink' : 'text-muted'">
                    <Check v-if="isDone(l)" :size="16" :stroke-width="2.4" aria-hidden="true" />
                    <component :is="CONTENT_TYPE_ICONS[l.contentType]" v-else :size="16" :stroke-width="2" aria-hidden="true" />
                  </span>
                  <span class="min-w-0 flex-1 truncate font-extrabold text-ink">{{ pickLocalized(l.titleEn, l.titleTh, lang) }}</span>
                  <span class="t-caption">{{ t('courses.duration', { minutes: l.readingMinutes }) }}</span>
                </NuxtLink>
              </li>
            </ul>
          </section>
        </div>

        <aside class="flex flex-col gap-4">
          <section class="card p-5">
            <h2 class="h-section !text-[15px]">{{ t('dashboard.yourProgress') }}</h2>
            <p class="mt-3 text-2xl font-extrabold">{{ done }}<span class="text-sm font-normal text-muted">/{{ lessons.length }}</span></p>
            <UiProgress class="mt-3" :value="mounted ? percent : 0" :label="course.title" />
          </section>
          <section v-if="course.tags.length" class="card p-5">
            <h2 class="h-section !text-[15px]">{{ t('coursePage.topics') }}</h2>
            <ul class="mt-3 flex flex-wrap gap-1.5">
              <li v-for="tag in course.tags" :key="tag.id" class="tag tag-neutral"><TagIcon :size="11" :stroke-width="2" aria-hidden="true" />{{ tagLabel(tag) }}</li>
            </ul>
          </section>
        </aside>
      </div>
    </template>
  </div>
</template>
