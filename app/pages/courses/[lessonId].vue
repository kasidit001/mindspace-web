<script setup lang="ts">
import { BookOpen, Check, Clock, ListTree, RefreshCw, Unplug } from '@lucide/vue'

definePageMeta({ layout: 'course' })

const route = useRoute()
const lessonId = computed(() => Number(route.params.lessonId))

const { data: lesson, status, error, refresh } = useLesson(lessonId)
const { data: courses } = useCourses()
const { isDone } = useCourseTotals()
const progress = useProgressStore()
const { t, lang } = useLanguage()
const { courseTitle, tagLabel } = useCourseLabels()

// Thai is a partial translation layered on English — fall back whenever a
// lesson has no Thai copy yet (see ~/utils/localizedLesson).
const lessonTitle = computed(() =>
  lesson.value ? pickLocalized(lesson.value.titleEn, lesson.value.titleTh, lang.value) : ''
)
const lessonContent = computed(() =>
  lesson.value ? pickLocalized(lesson.value.contentEn, lesson.value.contentTh, lang.value) : ''
)

// Completion is an explicit action (the "Mark as Read" button) — it used to
// fire automatically the instant a lesson loaded, which counted a lesson as
// done whether or not anyone actually read it.
function markAsRead() {
  if (lesson.value) progress.markCompleted(lesson.value.id)
}
const completed = computed(() => !!lesson.value && isDone(lesson.value.id))

const hasLab = computed(() => !!lesson.value?.labs?.length)
const labTotal = computed(() => lesson.value?.labs?.length ?? 0)
const labsPassed = ref(0)
const labPassed = ref(false)
// A lesson with a coding lab can only be marked read once its tests pass; one
// without keeps the old self-reported behavior.
// Quizzes and output predictions are practice and never block it.
const hasGatedLab = computed(() => !!lesson.value?.labs?.some((l) => l.kind !== 'quiz' && l.kind !== 'predict'))
const canMarkAsRead = computed(() => !hasGatedLab.value || labPassed.value)

const siblingLessons = computed(() => {
  const course = courses.value?.find((c) => c.id === lesson.value?.courseId)
  if (!course) return []
  return [...course.lessons].sort((a, b) => a.order - b.order)
})
const currentIndex = computed(() => siblingLessons.value.findIndex((l) => l.id === lessonId.value))
const nextLesson = computed(() =>
  currentIndex.value >= 0 ? siblingLessons.value[currentIndex.value + 1] : undefined
)
const previousLesson = computed(() =>
  currentIndex.value > 0 ? siblingLessons.value[currentIndex.value - 1] : undefined
)

// The level chip next to the reading time, in the reference's tag colors.
const levelTone = { Beginner: 'done', Intermediate: 'blue', Advanced: 'tutor' } as const
const currentCourseFull = computed(() => courses.value?.find((c) => c.id === lesson.value?.courseId))
const level = computed(() => (currentCourseFull.value ? getCourseLevel(currentCourseFull.value) : null))

// Rough estimate — word count over a 200wpm reading pace, matching the
// convention on most docs/blog sites. Not meant to be precise.
const readingMinutes = computed(() => {
  const words = lessonContent.value.trim().split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.round(words / 200))
})

const readPane = ref<HTMLElement | null>(null)
const prose = ref<HTMLElement | null>(null)
const { entries: outline, activeId, jumpTo } = useLessonOutline(prose, readPane)
// Reference-page lessons (`rp-*`) carry their own controls: the tree's open/close
// all buttons and the jump links, which must scroll the reading pane.
function onProseClick(event: MouseEvent) {
  const target = event.target as HTMLElement
  const toggle = target.closest<HTMLElement>('[data-tree]')
  if (toggle) {
    const open = toggle.dataset.tree === 'open'
    toggle.closest('.rp-card')?.querySelectorAll('details').forEach((d) => { d.open = open })
    return
  }
  const link = target.closest<HTMLAnchorElement>('.rp-jump a')
  if (link) {
    event.preventDefault()
    jumpTo(decodeURIComponent(link.hash.slice(1)))
  }
}
const outlineDisclosure = ref<HTMLDetailsElement | null>(null)
function jumpFromDisclosure(id: string) {
  if (outlineDisclosure.value) outlineDisclosure.value.open = false
  nextTick(() => jumpTo(id))
}

// With a lab there are two things to look at. Side by side when the page has
// room for both, one at a time (these tabs) when it doesn't — decided in CSS
// from the width this page really has, so a docked tutor counts. Both stay
// mounted either way, so switching never loses code.
const tab = ref<'read' | 'lab'>('read')

// Drag, or use the arrow keys, to give the lab more or less of the width.
const LAB_MIN = 32
const LAB_MAX = 62
const labWidth = useState('lab-width', () => 46)
const setLabWidth = (value: number) => { labWidth.value = Math.round(Math.min(LAB_MAX, Math.max(LAB_MIN, value))) }
const workspace = ref<HTMLElement | null>(null)

function startResize(event: PointerEvent) {
  const handle = event.currentTarget as HTMLElement
  handle.setPointerCapture(event.pointerId)
  const move = (e: PointerEvent) => {
    const box = workspace.value?.getBoundingClientRect()
    if (box?.width) setLabWidth(((box.right - e.clientX) / box.width) * 100)
  }
  const stop = () => {
    handle.removeEventListener('pointermove', move)
    handle.removeEventListener('pointerup', stop)
    handle.removeEventListener('pointercancel', stop)
  }
  handle.addEventListener('pointermove', move)
  handle.addEventListener('pointerup', stop)
  handle.addEventListener('pointercancel', stop)
}

watch(lessonId, () => {
  labPassed.value = false
  labsPassed.value = 0
  tab.value = 'read'
  readPane.value?.scrollTo({ top: 0 })
})
</script>

<template>
  <div class="reader flex h-full flex-col">
    <div v-if="status === 'pending'" class="flex-1 overflow-y-auto p-3.5" aria-busy="true">
      <div class="sheet mx-auto max-w-[52rem] space-y-6 p-6 sm:p-10">
        <div class="skeleton h-8 w-2/3" />
        <UiSkeleton :lines="5" />
        <UiSkeleton :lines="4" />
      </div>
    </div>

    <div v-else-if="error || !lesson" class="flex-1 overflow-y-auto p-4">
      <UiState tone="error" :icon="Unplug" :title="t('lesson.loadError')" :body="t('lesson.loadErrorBody')">
        <UiButton variant="primary" @click="refresh()">
          <RefreshCw :size="14" :stroke-width="2" aria-hidden="true" />
          {{ t('sidebar.reconnect') }}
        </UiButton>
        <UiButton to="/courses">{{ t('sidebar.backToCourses') }}</UiButton>
      </UiState>
    </div>

    <template v-else>
      <div v-if="hasLab" class="lab-tabs shrink-0 gap-2 border-b border-line px-3 py-2">
        <button type="button" class="nav-tab flex-1 justify-center !px-3" :class="{ 'nav-tab-active': tab === 'read' }" :aria-pressed="tab === 'read'" @click="tab = 'read'">
          <BookOpen :size="14" :stroke-width="2" aria-hidden="true" />
          {{ t('lesson.tabRead') }}
        </button>
        <button type="button" class="nav-tab flex-1 justify-center !px-3" :class="{ 'nav-tab-active': tab === 'lab' }" :aria-pressed="tab === 'lab'" @click="tab = 'lab'">
          {{ t('lab.title') }}
          <span class="tag" :class="labPassed ? 'tag-done' : 'tag-neutral'">{{ labsPassed }}/{{ labTotal }}</span>
        </button>
      </div>

      <div ref="workspace" class="workspace flex min-h-0 flex-1" :class="{ 'has-lab': hasLab }" :data-tab="tab" :style="{ '--lab-width': `${labWidth}%` }">
        <div ref="readPane" class="read-pane scrollbar-thin min-w-0 flex-1 overflow-y-auto pb-[84px] tab:pb-0">
          <div class="read-grid mx-auto grid w-full max-w-[104rem] grid-cols-1 items-start gap-8 pb-10 pl-3 pr-3 pt-6 sm:pl-6 sm:pr-6 desk:pl-2">
            <article class="sheet mx-auto w-full min-w-0 px-3 pb-8 sm:px-8 sm:pb-12">
              <header class="px-1 pt-6 sm:px-[18px] sm:pt-10">
                <p class="crumb flex flex-wrap items-center gap-y-1 text-[12.5px] font-medium text-ink-2">
                  <span>{{ courseTitle(lesson.course.slug, lesson.course.title) }}</span>
                  <template v-if="currentIndex >= 0">
                    <span class="mx-1 text-muted-2" aria-hidden="true">/</span>
                    <span>{{ t('lesson.lessonOf', { current: currentIndex + 1, total: siblingLessons.length }) }}</span>
                  </template>
                </p>
                <div class="mt-3 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
                  <h1 class="min-w-0 text-balance text-[clamp(22px,6.4vw,30px)] font-extrabold leading-[1.12]" style="letter-spacing: -0.015em"><FormattedTitle :text="lessonTitle" /></h1>
                  <p class="flex flex-wrap gap-[9px] max-sm:gap-1.5">
                    <UiTag tone="note"><Clock :size="12" :stroke-width="2" aria-hidden="true" />{{ t('lesson.minRead', { count: readingMinutes }) }}</UiTag>
                    <UiTag v-if="level" :tone="levelTone[level]">{{ t(`courses.level${level}`) }}</UiTag>
                    <UiTag v-if="hasLab" :tone="labPassed ? 'done' : 'tutor'">{{ t('lesson.labStatus', { passed: labsPassed, total: labTotal }) }}</UiTag>
                    <UiTag v-if="completed" tone="done"><Check :size="12" :stroke-width="2.5" aria-hidden="true" />{{ t('sidebar.completed') }}</UiTag>
                  </p>
                </div>
              </header>

              <!-- The outline, when there's no column for it. -->
              <details v-if="outline.length > 1" ref="outlineDisclosure" class="inline-outline card mx-1 mt-4 bg-paper-2 sm:mx-[18px]">
                <summary class="flex min-h-11 cursor-pointer items-center gap-2 px-3 text-ui font-bold">
                  <ListTree :size="15" :stroke-width="2" aria-hidden="true" />
                  {{ t('lesson.onThisPage') }}
                </summary>
                <LessonOutline class="px-3 pb-3" :entries="outline" :active-id="activeId" @jump="jumpFromDisclosure" />
              </details>

              <div ref="prose" class="prose mt-8 max-w-none px-1 sm:px-[18px]" @click.capture="onProseClick">
                <MDC :key="`${lesson.id}-${lang}`" :value="lessonContent" tag="div" />
              </div>

              <footer class="mt-14 flex flex-col items-start gap-6 px-1 sm:px-[18px]">
                <LessonCompletion class="w-full sm:w-auto" :done="completed" :allowed="canMarkAsRead" @complete="markAsRead" />
                <UiButton v-if="hasLab && !labPassed" class="to-lab" @click="tab = 'lab'">{{ t('lesson.openLab') }}</UiButton>
                <p v-if="!nextLesson && siblingLessons.length" class="text-ui text-muted">{{ t('lesson.lastLesson') }}</p>
              </footer>

              <LessonThread v-if="siblingLessons.length" :lessons="siblingLessons" :current-id="lessonId" />
            </article>

            <!-- The rail: where you are on the page, and what's left to do. -->
            <aside v-if="!hasLab" class="margin-panel sticky top-6 space-y-6">
              <LessonGuide
                :index="Math.max(currentIndex, 0)"
                :total="siblingLessons.length"
                :content-type="siblingLessons[currentIndex]?.contentType ?? 'article'"
                :outline="outline"
                :active-id="activeId"
                :previous="previousLesson"
                :next="nextLesson"
                @jump="jumpTo"
              />
              <LessonGoals :done="completed" :allowed="canMarkAsRead" :has-lab="false" :lab-passed="false" @complete="markAsRead" />
            </aside>
          </div>
        </div>

        <template v-if="hasLab">
          <div
            class="lab-divider"
            role="separator"
            tabindex="0"
            aria-orientation="vertical"
            :aria-label="t('lesson.resizeLab')"
            :aria-valuenow="labWidth"
            :aria-valuemin="LAB_MIN"
            :aria-valuemax="LAB_MAX"
            @pointerdown.prevent="startResize"
            @keydown.left.prevent="setLabWidth(labWidth + 3)"
            @keydown.right.prevent="setLabWidth(labWidth - 3)"
            @keydown.home.prevent="setLabWidth(LAB_MAX)"
            @keydown.end.prevent="setLabWidth(LAB_MIN)"
          />
          <section class="lab-pane scrollbar-thin min-w-0 overflow-y-auto p-3 pb-[84px] sm:p-3.5 tab:pb-3.5" :aria-label="t('lab.title')">
            <!-- Keyed: each lesson starts with its own labs and code. -->
            <CodeLab :key="lesson.id" :labs="lesson.labs!" @progress="labsPassed = $event" @passed="labPassed = true" />
            <div v-if="labPassed" class="mt-4">
              <LessonCompletion block :done="completed" :allowed="canMarkAsRead" @complete="markAsRead" />
            </div>
          </section>
        </template>
      </div>
    </template>
  </div>
</template>

<style scoped>
/* Everything here responds to the width of the reading area itself, not the
   window: the course rail and a docked tutor both take space from it. */
.reader {
  container: reader / inline-size;
}

.margin-panel {
  display: none;
}
@container reader (min-width: 56rem) {
  .workspace:not(.has-lab) .read-grid {
    grid-template-columns: minmax(0, 1fr) 340px;
  }
  .workspace:not(.has-lab) .margin-panel {
    display: block;
  }
  .workspace:not(.has-lab) .inline-outline {
    display: none;
  }
}

/* Lab: one pane at a time until both fit. */
.lab-tabs {
  display: flex;
}
.lab-divider {
  display: none;
}
.lab-pane {
  flex: 1;
}
.has-lab[data-tab='read'] .lab-pane,
.has-lab[data-tab='lab'] .read-pane {
  display: none;
}
@container reader (min-width: 54rem) {
  .lab-tabs,
  .to-lab {
    display: none;
  }
  .has-lab[data-tab] .read-pane {
    display: block;
  }
  .has-lab[data-tab] .lab-pane {
    display: block;
    flex: 0 0 var(--lab-width);
  }
  .lab-divider {
    display: block;
    position: relative;
    width: 0.75rem;
    flex: none;
    cursor: col-resize;
    touch-action: none;
    border-left: 1px solid rgb(var(--line));
  }
  .lab-divider::after {
    content: '';
    position: absolute;
    top: 50%;
    left: 0.2rem;
    width: 0.3rem;
    height: 3rem;
    transform: translateY(-50%);
    border: 1px solid rgb(var(--edge));
    border-radius: 999px;
    background: rgb(var(--raised));
  }
  .lab-divider:hover::after,
  .lab-divider:focus-visible::after {
    background: rgb(var(--action));
  }
}
</style>
