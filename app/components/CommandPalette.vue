<script setup lang="ts">
import { Check, CornerDownLeft, Search, Sparkles } from '@lucide/vue'
import type { LessonSummary } from '~/types/course'
import { CONTENT_TYPE_ICONS } from '~/utils/contentType'

const { data: courses, error, status: coursesStatus } = useCourses()
const { completedIn, isDone } = useCourseTotals()
const { ask } = useChatAsk()
const { t, lang } = useLanguage()
const { courseTitle, tagLabel } = useCourseLabels()

const open = useCommandPaletteOpen()
const tutorOpen = useChatDrawerOpen()

const query = ref('')
const activeIndex = ref(0)
const dialog = ref<HTMLDialogElement | null>(null)
const inputEl = ref<HTMLInputElement | null>(null)
const listId = useId()

interface Option {
  index: number
  lesson: LessonSummary
  title: string
}

/** Matching lessons under their course. `index` numbers every row across the
 *  groups, so the arrow keys walk the list as one. A course whose name matches
 *  keeps all its lessons. */
const groups = computed(() => {
  const q = query.value.trim().toLowerCase()
  let index = 0
  return (courses.value ?? []).flatMap((course) => {
    const courseMatches = `${course.title} ${courseTitle(course.slug, course.title)}`.toLowerCase().includes(q)
    const options: Option[] = [...course.lessons]
      .sort((a, b) => a.order - b.order)
      .map((lesson) => ({ lesson, title: pickLocalized(lesson.titleEn, lesson.titleTh, lang.value) }))
      .filter((o) => !q || courseMatches || o.title.toLowerCase().includes(q))
      .map((o) => ({ ...o, index: index++ }))
    return options.length ? [{ course, options }] : []
  })
})

const lessonOptions = computed(() => groups.value.flatMap((g) => g.options))
const question = computed(() => query.value.trim())
// "Ask the tutor" is always the last row once something is typed.
const askIndex = computed(() => (question.value ? lessonOptions.value.length : -1))
const optionCount = computed(() => lessonOptions.value.length + (question.value ? 1 : 0))
const optionId = (index: number) => `${listId}-option-${index}`

watch(query, () => { activeIndex.value = 0 })

function close() {
  open.value = false
}

async function select(index: number) {
  if (index === askIndex.value) {
    const q = question.value
    close()
    tutorOpen.value = true
    await ask(q)
    return
  }
  const option = lessonOptions.value[index]
  if (!option) return
  close()
  await navigateTo(`/courses/${option.lesson.id}`)
}

function move(step: number) {
  if (!optionCount.value) return
  activeIndex.value = Math.min(Math.max(activeIndex.value + step, 0), optionCount.value - 1)
  nextTick(() => document.getElementById(optionId(activeIndex.value))?.scrollIntoView({ block: 'nearest' }))
}

function onKeydownInput(event: KeyboardEvent) {
  // Thai and other input methods use Enter to commit composed text.
  if (event.isComposing) return
  if (event.key === 'ArrowDown') move(1)
  else if (event.key === 'ArrowUp') move(-1)
  else if (event.key === 'Enter') select(activeIndex.value)
  else return
  event.preventDefault()
}

function onKeydownGlobal(event: KeyboardEvent) {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    open.value = !open.value
  }
}

// A native modal <dialog> gives the focus trap, Escape and focus restore.
watch(open, async (isOpen) => {
  const el = dialog.value
  if (!el) return
  if (isOpen && !el.open) {
    query.value = ''
    activeIndex.value = 0
    el.showModal()
    await nextTick()
    inputEl.value?.focus()
  } else if (!isOpen && el.open) {
    el.close()
  }
})

onMounted(() => window.addEventListener('keydown', onKeydownGlobal))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydownGlobal))
</script>

<template>
  <dialog
    ref="dialog"
    class="palette pop"
    :aria-label="t('shell.search')"
    @close="close"
    @click.self="close"
  >
    <div v-if="open" class="flex max-h-[inherit] flex-col">
      <div class="flex h-[60px] shrink-0 items-center gap-[13px] border-b-[1.3px] border-line-strong pl-5 pr-4" style="background: linear-gradient(var(--hi-soft), transparent)">
        <Search :size="18" :stroke-width="2" class="shrink-0 text-ink-2" aria-hidden="true" />
        <input
          ref="inputEl"
          v-model="query"
          type="text"
          role="combobox"
          aria-expanded="true"
          aria-autocomplete="list"
          :aria-controls="listId"
          :aria-activedescendant="optionCount ? optionId(activeIndex) : undefined"
          :aria-label="t('shell.search')"
          :placeholder="t('commandPalette.placeholder')"
          class="h-full min-w-0 flex-1 bg-transparent text-base font-semibold text-ink placeholder:font-medium placeholder:text-muted-2 focus:outline-none"
          @keydown="onKeydownInput"
        >
        <button type="button" class="grid h-5 min-w-5 place-items-center rounded-[5px] border border-line-strong border-b-2 bg-paper-2 px-[5px] text-[10.5px] font-bold text-muted" @click="close">esc</button>
      </div>

      <UiLoading v-if="!lessonOptions.length && coursesStatus === 'pending'" class="justify-center px-6 pb-9 pt-10" />
      <p v-else-if="!lessonOptions.length" class="px-6 pb-9 pt-10 text-center text-[12.5px] text-muted" role="status">
        {{ question ? t('commandPalette.noMatches') : error ? t('sidebar.loadError') : t('commandPalette.noLessons') }}
      </p>

      <div :id="listId" role="listbox" :aria-label="t('shell.search')" class="scrollbar-thin min-h-0 overflow-y-auto px-2.5 pb-2.5 pt-1">
        <div v-for="group in groups" :key="group.course.id" role="group" :aria-label="courseTitle(group.course.slug, group.course.title)">
          <div class="flex items-baseline justify-between gap-3 px-3 pb-1.5 pt-3.5 text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-muted" aria-hidden="true">
            <span class="truncate">{{ courseTitle(group.course.slug, group.course.title) }}</span>
            <span class="shrink-0 font-semibold normal-case tracking-[0.02em] text-muted-2 tabular-nums">{{ completedIn(group.course) }}/{{ group.course.lessons.length }}</span>
          </div>
          <div
            v-for="option in group.options"
            :id="optionId(option.index)"
            :key="option.lesson.id"
            role="option"
            :aria-selected="option.index === activeIndex"
            class="palette-option !grid grid-cols-[32px_minmax(0,1fr)_auto] !gap-x-[13px]"
            :class="{ 'palette-option-active': option.index === activeIndex }"
            @mousemove="activeIndex = option.index"
            @click="select(option.index)"
          >
            <span class="tile size-8 !rounded-[9px]" :class="isDone(option.lesson.id) ? 'bg-done' : 'bg-raised'">
              <Check v-if="isDone(option.lesson.id)" :size="15" :stroke-width="2.5" :aria-label="t('sidebar.completed')" />
              <component :is="CONTENT_TYPE_ICONS[option.lesson.contentType]" v-else :size="15" :stroke-width="2" aria-hidden="true" />
            </span>
            <span class="line-clamp-2 min-w-0 text-[13.5px] font-bold">{{ option.title }}</span>
            <span class="shrink-0 text-[11px] font-semibold text-muted-2">{{ t('lesson.minRead', { count: option.lesson.readingMinutes ?? 1 }) }}</span>
          </div>
        </div>

        <div
          v-if="question"
          :id="optionId(askIndex)"
          role="option"
          :aria-selected="askIndex === activeIndex"
          class="palette-option mt-2"
          :class="{ 'palette-option-active !bg-tutor': askIndex === activeIndex }"
          @mousemove="activeIndex = askIndex"
          @click="select(askIndex)"
        >
          <span class="tile size-8 !rounded-[9px] bg-tutor"><Sparkles :size="15" :stroke-width="2" aria-hidden="true" /></span>
          <span class="min-w-0 flex-1 break-words">
            {{ t('commandPalette.askAiTutor') }} <span class="font-bold">“{{ question }}”</span>
          </span>
          <CornerDownLeft :size="14" :stroke-width="2" class="shrink-0 text-muted" aria-hidden="true" />
        </div>
      </div>

      <div class="hidden h-10 shrink-0 items-center gap-[18px] border-t border-line bg-paper-2 px-[18px] text-[11px] text-muted [@media(pointer:fine)]:flex">
        <span class="flex items-center gap-1"><UiKbd>↑</UiKbd><UiKbd>↓</UiKbd> {{ t('commandPalette.navigate') }}</span>
        <span class="flex items-center gap-1"><UiKbd>↵</UiKbd> {{ t('commandPalette.select') }}</span>
        <span class="flex items-center gap-1"><UiKbd>esc</UiKbd> {{ t('commandPalette.close') }}</span>
      </div>
    </div>
  </dialog>
</template>
