<script setup lang="ts">
import { Check, ChevronRight } from '@lucide/vue'
import type { LessonSummary } from '~/types/course'
import { CONTENT_TYPE_ICONS } from '~/utils/contentType'

// The reference's course tree: modules as colored folders that fold open,
// lessons hanging off a thin tree line, the one you're on pressed in green.
const props = defineProps<{ lessons: LessonSummary[] }>()

const route = useRoute()
const progress = useProgressStore()
const { t, lang } = useLanguage()

// Server-rendered progress would be wrong (localStorage is client-only), so
// ticks only switch on once mounted.
const mounted = ref(false)
onMounted(() => { mounted.value = true })

// Consecutive lessons sharing a `section` label form one module. Most courses
// have no sections at all: those are one open, headless module.
interface Module { key: number; titleEn: string | null; titleTh: string | null; lessons: LessonSummary[] }
const modules = computed<Module[]>(() => {
  const result: Module[] = []
  for (const lesson of props.lessons) {
    const last = result.at(-1)
    if (last && last.titleEn === lesson.sectionEn) last.lessons.push(lesson)
    else result.push({ key: result.length, titleEn: lesson.sectionEn, titleTh: lesson.sectionTh, lessons: [lesson] })
  }
  return result
})

const currentId = computed(() => {
  const id = Number(route.params.lessonId)
  return Number.isInteger(id) ? id : undefined
})
const closed = ref(new Set<number>())
// Open the module you're reading in, whenever you move to another one.
watch([currentId, modules], () => {
  const owner = modules.value.find((m) => m.lessons.some((l) => l.id === currentId.value))
  if (owner && closed.value.has(owner.key)) {
    closed.value = new Set([...closed.value].filter((k) => k !== owner.key))
  }
}, { immediate: true })

const isOpen = (m: Module) => !m.titleEn || !closed.value.has(m.key)
function toggle(m: Module) {
  const next = new Set(closed.value)
  if (next.has(m.key)) next.delete(m.key)
  else next.add(m.key)
  closed.value = next
}
const doneIn = (m: Module) => (mounted.value ? m.lessons.filter((l) => progress.isCompleted(l.id)).length : 0)
</script>

<template>
  <div>
    <section v-for="(mod, i) in modules" :key="mod.key">
      <button
        v-if="mod.titleEn"
        type="button"
        class="mt-2 flex min-h-[40px] w-full items-center py-1 text-left text-sm font-semibold text-ink"
        :aria-expanded="isOpen(mod)"
        @click="toggle(mod)"
      >
        <ChevronRight :size="15" :stroke-width="2" class="mr-[13px] shrink-0 transition-transform duration-300 ease-out" :class="{ 'rotate-90': isOpen(mod) }" aria-hidden="true" />
        <UiFolder :tone="i" class="mr-[11px]" />
        <span class="line-clamp-2 min-w-0 leading-tight">{{ pickLocalized(mod.titleEn, mod.titleTh, lang) }}</span>
        <span class="ml-auto shrink-0 pl-2 text-[11px] font-semibold tabular-nums text-muted-2">{{ doneIn(mod) }}/{{ mod.lessons.length }}</span>
      </button>

      <div class="grid transition-[grid-template-rows] duration-[340ms] ease-out" :class="isOpen(mod) ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'">
        <div class="min-h-0 overflow-hidden">
          <ul class="tree-lessons transition duration-[340ms] ease-out" :class="isOpen(mod) ? 'translate-y-0 opacity-100' : '-translate-y-1.5 opacity-0'">
            <li v-for="lesson in mod.lessons" :key="lesson.id" class="tree-row" :class="{ 'tree-row-current': currentId === lesson.id }">
              <NuxtLink :to="`/courses/${lesson.id}`" class="tree-link" :tabindex="isOpen(mod) ? 0 : -1" :aria-current="currentId === lesson.id ? 'page' : undefined">
                <span class="mr-[11px] inline-flex shrink-0" :class="currentId === lesson.id ? 'text-ink' : mounted && progress.isCompleted(lesson.id) ? 'text-done-ink' : 'text-muted-2'">
                  <Check v-if="mounted && progress.isCompleted(lesson.id)" :size="15" :stroke-width="2.5" :aria-label="t('sidebar.completed')" />
                  <component :is="CONTENT_TYPE_ICONS[lesson.contentType]" v-else :size="15" :stroke-width="1.75" :aria-label="t(`dashboard.contentType.${lesson.contentType}`)" />
                </span>
                <span class="tree-title"><FormattedTitle :text="pickLocalized(lesson.titleEn, lesson.titleTh, lang)" /></span>
              </NuxtLink>
            </li>
          </ul>
        </div>
      </div>
    </section>
  </div>
</template>
