<script setup lang="ts">
import { Check, ChevronDown, CircleAlert, Lightbulb, Play, Send, Terminal, X } from '@lucide/vue'
import type { LessonLab } from '~/types/course'
import type { CodeLabResult, CodePreviewResult } from '~/utils/runCodeLab'
import type { SqlResult } from '~/utils/runSqlLab'

const props = defineProps<{ labs: LessonLab[] }>()
const { lang } = useLanguage()
const localLabs = computed(() => props.labs.map((l) => localizeLab(l, lang.value)))
const emit = defineEmits<{ passed: []; progress: [passedCount: number]; attempt: [labId: string, pass: boolean] }>()

const { t } = useLanguage()
const progress = useProgressStore()

const activeIndex = ref(0)
const activeLab = computed<LessonLab>(() => localLabs.value[activeIndex.value]!)

// The instructions fold away to give the editor and results more room.
const instructionsOpen = ref(true)
const instructionsId = useId()
const editorId = useId()
const editorHintId = useId()

// Per-lab state, keyed by lab id, so switching the active lab (or coming
// back to one already attempted) doesn't lose anything.
const codeByLab = reactive<Record<string, string>>(
  Object.fromEntries(localLabs.value.map((l) => [l.id, l.starterCode]))
)
const resultByLab = reactive<Record<string, CodeLabResult | null>>(
  Object.fromEntries(localLabs.value.map((l) => [l.id, null]))
)
const runningByLab = reactive<Record<string, boolean>>(
  Object.fromEntries(localLabs.value.map((l) => [l.id, false]))
)
// "Run Code" (ungraded — just execute and show console output) is kept
// separate from "Submit Answer" (graded, below) so trying code out doesn't
// get conflated with an actual attempt.
const previewByLab = reactive<Record<string, CodePreviewResult | null>>(
  Object.fromEntries(localLabs.value.map((l) => [l.id, null]))
)
const previewRunningByLab = reactive<Record<string, boolean>>(
  Object.fromEntries(localLabs.value.map((l) => [l.id, false]))
)
// SQL labs show the learner's result table instead of console output.
const sqlByLab = reactive<Record<string, SqlResult | null>>({})
const isSql = computed(() => activeLab.value.kind === 'sql')
// Quiz and predict drills are answered, not coded: no editor, no Run button.
const isDrill = computed(() => activeLab.value.kind === 'quiz' || activeLab.value.kind === 'predict')
const isGated = (l: LessonLab) => l.kind !== 'quiz' && l.kind !== 'predict'
const activeSql = computed(() => sqlByLab[activeLab.value.id] ?? null)
const passedLabIds = ref(new Set<string>())

const activeCode = computed({
  get: () => codeByLab[activeLab.value.id]!,
  set: (v: string) => { codeByLab[activeLab.value.id] = v }
})
const activeResult = computed(() => resultByLab[activeLab.value.id] ?? null)
const activeRunning = computed(() => runningByLab[activeLab.value.id] ?? false)
const activePreview = computed(() => previewByLab[activeLab.value.id] ?? null)
const activePreviewRunning = computed(() => previewRunningByLab[activeLab.value.id] ?? false)

const passedCount = computed(() => activeResult.value?.checks.filter((c) => c.pass).length ?? 0)
const totalCount = computed(() => activeResult.value?.checks.length ?? 0)
const activeAllPassed = computed(() => activeResult.value?.ok && totalCount.value > 0 && passedCount.value === totalCount.value)

// Marking a lesson read is gated on its coding labs; quizzes and predictions
// are practice, so they only count when a lesson has nothing else.
const allLabsPassed = computed(() => {
  const gated = localLabs.value.filter(isGated)
  return (gated.length ? gated : localLabs.value).every((l) => passedLabIds.value.has(l.id))
})

function onDrillAttempt(pass: boolean) {
  const lab = activeLab.value
  emit('attempt', lab.id, pass)
  if (pass) {
    const next = new Set(passedLabIds.value)
    next.add(lab.id)
    passedLabIds.value = next
  }
}
watch(allLabsPassed, (passed) => {
  if (passed) emit('passed')
})
watch(() => passedLabIds.value.size, (size) => emit('progress', size))

async function runPreview() {
  const lab = activeLab.value
  previewRunningByLab[lab.id] = true
  previewByLab[lab.id] = null
  try {
    if (lab.kind === 'sql') {
      sqlByLab[lab.id] = await runSqlQuery(lab.setupSql ?? '', codeByLab[lab.id]!)
      return
    }
    previewByLab[lab.id] = await runCodePreview(codeByLab[lab.id]!)
  } finally {
    previewRunningByLab[lab.id] = false
  }
}

async function submitAnswer() {
  const lab = activeLab.value
  runningByLab[lab.id] = true
  resultByLab[lab.id] = null
  try {
    const result = lab.kind === 'sql'
      ? await runSqlLab(lab.setupSql ?? '', codeByLab[lab.id]!, lab.expected!, lab.orderMatters ?? false)
      : await runCodeLab(codeByLab[lab.id]!, lab.testCode ?? '')
    if (lab.kind === 'sql') sqlByLab[lab.id] = (result as unknown as { actual: SqlResult }).actual
    resultByLab[lab.id] = result
    const total = result.checks.length
    const pass = result.ok && total > 0 && result.checks.every((c) => c.pass)
    emit('attempt', lab.id, pass)
    if (pass) {
      const next = new Set(passedLabIds.value)
      next.add(lab.id)
      passedLabIds.value = next
    }
  } finally {
    runningByLab[lab.id] = false
  }
}

function revealHint(lab: LessonLab) {
  progress.useHint(lab.id)
}

// Tab inserts two spaces. So the editor isn't a keyboard trap, Escape hands
// the next Tab back to the browser, and Shift+Tab is never taken over.
const tabReleased = ref(false)
function onTab(event: KeyboardEvent) {
  if (event.shiftKey || tabReleased.value) {
    tabReleased.value = false
    return
  }
  event.preventDefault()
  const el = event.target as HTMLTextAreaElement
  const start = el.selectionStart
  const end = el.selectionEnd
  activeCode.value = activeCode.value.slice(0, start) + '  ' + activeCode.value.slice(end)
  nextTick(() => {
    el.selectionStart = el.selectionEnd = start + 2
  })
}

// ⌘/Ctrl + Enter submits from inside the editor.
function onSubmitShortcut() {
  if (!activeRunning.value) submitAnswer()
}

// Line-number gutter for the editor: a scroll-synced column, not a real
// editor — no syntax highlighting, just enough to stop feeling like a bare
// <textarea> for anything more than a couple of lines. Lines don't wrap, so
// each number stays next to its line.
const gutterEl = ref<HTMLElement | null>(null)
const lineCount = computed(() => Math.max(1, activeCode.value.split('\n').length))
function syncGutterScroll(event: Event) {
  if (gutterEl.value) gutterEl.value.scrollTop = (event.target as HTMLTextAreaElement).scrollTop
}
</script>

<template>
  <UiSheet flush class="not-prose">
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-line px-6 py-4">
      <h2 class="text-ui font-extrabold">{{ localLabs.every((l) => l.kind === 'quiz' || l.kind === 'predict') ? t('lab.drillTitle') : t('lab.title') }}</h2>

      <!-- One numbered switch per lab, only when there's more than one. -->
      <div v-if="localLabs.length > 1" class="flex items-center gap-2">
        <span class="text-label text-muted">{{ t('lab.labProgress', { current: activeIndex + 1, total: localLabs.length }) }}</span>
        <button
          v-for="(lab, i) in localLabs"
          :key="lab.id"
          type="button"
          class="flex size-7 items-center justify-center rounded-lg border border-edge text-label font-bold [@media(pointer:coarse)]:size-11"
          :class="[passedLabIds.has(lab.id) ? 'bg-done' : i === activeIndex ? 'bg-action' : 'bg-raised', { 'shadow-pop': i === activeIndex }]"
          :aria-label="passedLabIds.has(lab.id) ? `${t('lab.goToLab', { n: i + 1 })} (${t('sidebar.completed')})` : t('lab.goToLab', { n: i + 1 })"
          :aria-current="i === activeIndex ? 'step' : undefined"
          @click="activeIndex = i"
        >
          <Check v-if="passedLabIds.has(lab.id)" :size="13" :stroke-width="3" aria-hidden="true" />
          <template v-else>{{ i + 1 }}</template>
        </button>
      </div>
    </div>

    <div class="space-y-6 p-6">
      <div>
        <button
          type="button"
          class="flex min-h-8 w-full items-center justify-between gap-3 text-left [@media(pointer:coarse)]:min-h-11"
          :aria-expanded="instructionsOpen"
          :aria-controls="instructionsId"
          :title="instructionsOpen ? t('lab.hideInstructions') : t('lab.showInstructions')"
          @click="instructionsOpen = !instructionsOpen"
        >
          <span class="text-[16px] font-extrabold">{{ activeLab.title }}</span>
          <ChevronDown :size="15" :stroke-width="2" class="shrink-0 transition-transform duration-300" :class="{ '-rotate-90': !instructionsOpen }" aria-hidden="true" />
        </button>
        <div v-show="instructionsOpen" :id="instructionsId">
          <p class="mt-3 whitespace-pre-line font-reading text-[15px] leading-[1.75] text-ink-2"><LabInline :text="activeLab.instructions" /></p>

          <SqlTable v-if="isSql && activeLab.expected" class="mt-5" :caption="t('lab.expectedResult')" :columns="activeLab.expected.columns" :rows="activeLab.expected.rows" />

          <template v-if="activeLab.hint">
            <p v-if="progress.hasUsedHint(activeLab.id)" class="mt-4 flex items-start gap-3 rounded-xl border border-edge bg-note px-4 py-3 font-reading text-sm">
              <Lightbulb :size="14" :stroke-width="2" class="mt-0.5 shrink-0" aria-hidden="true" />
              {{ activeLab.hint }}
            </p>
            <UiButton v-else size="sm" class="mt-4" @click="revealHint(activeLab)">
              <Lightbulb :size="13" :stroke-width="2" aria-hidden="true" />
              {{ t('lab.viewHint', { cost: HINT_POINT_COST }) }}
            </UiButton>
          </template>
        </div>
      </div>

      <LabQuiz v-if="activeLab.kind === 'quiz'" :key="activeLab.id" :lab="activeLab" @attempt="onDrillAttempt" />
      <LabPredict v-else-if="activeLab.kind === 'predict'" :key="activeLab.id" :lab="activeLab" @attempt="onDrillAttempt" />

      <template v-if="!isDrill">
      <div>
        <div class="flex overflow-hidden rounded-lg border border-edge bg-raised focus-within:shadow-pop">
          <div
            ref="gutterEl"
            class="select-none overflow-hidden border-r border-line px-3 py-4 text-right font-mono text-ui leading-6 text-muted"
            aria-hidden="true"
          >
            <div v-for="n in lineCount" :key="n">{{ n }}</div>
          </div>
          <textarea
            :id="editorId"
            v-model="activeCode"
            wrap="off"
            spellcheck="false"
            autocapitalize="off"
            autocomplete="off"
            autocorrect="off"
            :aria-label="`${t('lab.editor')}: ${activeLab.title}`"
            :aria-describedby="editorHintId"
            class="scrollbar-thin h-72 min-h-32 min-w-0 flex-1 resize-y whitespace-pre bg-transparent px-4 py-4 font-mono text-ui leading-6 text-ink outline-none focus-visible:outline-none"
            @keydown.tab="onTab"
            @keydown.esc="tabReleased = true"
            @keydown.meta.enter.prevent="onSubmitShortcut"
            @keydown.ctrl.enter.prevent="onSubmitShortcut"
            @blur="tabReleased = false"
            @scroll="syncGutterScroll"
          />
        </div>
        <p :id="editorHintId" class="mt-3 hidden flex-wrap gap-x-4 gap-y-1 text-label text-muted [@media(pointer:fine)]:flex">
          <span><UiKbd>⌘</UiKbd> <UiKbd>↵</UiKbd> {{ t('lab.submitAnswer') }}</span>
          <span><UiKbd>esc</UiKbd> {{ t('lab.escHint') }}</span>
        </p>
      </div>

      <div class="flex flex-wrap gap-4">
        <UiButton :loading="activePreviewRunning" @click="runPreview">
          <Play v-if="!activePreviewRunning" :size="14" :stroke-width="2" aria-hidden="true" />
          {{ activePreviewRunning ? t('lab.running') : t('lab.runCode') }}
        </UiButton>
        <UiButton variant="primary" :loading="activeRunning" @click="submitAnswer">
          <Send v-if="!activeRunning" :size="14" :stroke-width="2" aria-hidden="true" />
          {{ activeRunning ? t('lab.running') : t('lab.submitAnswer') }}
        </UiButton>
      </div>

      <div v-if="isSql && activeSql" role="status">
        <p v-if="activeSql.timedOut" class="rounded-lg border border-edge bg-problem px-3 py-2 text-ui">{{ t('lab.timeout') }}</p>
        <p v-else-if="activeSql.error" class="flex items-start gap-2 rounded-lg border border-edge bg-problem px-3 py-2 font-mono text-label"><CircleAlert :size="15" :stroke-width="2" class="mt-0.5 shrink-0" aria-hidden="true" />{{ activeSql.error }}</p>
        <SqlTable v-else :caption="t('lab.yourResult', { count: activeSql.rows.length })" :columns="activeSql.columns" :rows="activeSql.rows" />
      </div>

      <div v-if="activePreview && !isSql" class="rounded-lg border border-line" role="status">
        <p class="flex items-center gap-1.5 border-b border-line px-3 py-1.5 text-label font-bold text-muted">
          <Terminal :size="12" :stroke-width="2" aria-hidden="true" />
          {{ t('lab.consoleOutput') }}
        </p>
        <div class="scrollbar-thin max-h-48 overflow-auto p-3 font-mono text-label">
          <p v-if="!activePreview.ok && activePreview.timedOut" class="text-problem-ink">{{ t('lab.timeout') }}</p>
          <p v-else-if="!activePreview.ok && activePreview.error" class="text-problem-ink">{{ activePreview.error }}</p>
          <template v-else-if="activePreview.logs.length">
            <p v-for="(line, i) in activePreview.logs" :key="i" class="whitespace-pre-wrap break-words">{{ line }}</p>
          </template>
          <p v-else class="text-muted">{{ t('lab.noOutput') }}</p>
        </div>
      </div>

      <!-- Announced as one block when a submission comes back. -->
      <div aria-live="polite" class="space-y-4 empty:!mt-0">
        <p v-if="!isSql && activeResult && !activeResult.ok && activeResult.timedOut" class="rounded-lg border border-edge bg-problem px-3 py-2 text-ui">
          {{ t('lab.timeout') }}
        </p>
        <p v-else-if="activeAllPassed" class="rounded-xl border border-edge bg-done px-4 py-3 text-ui font-bold">
          {{ allLabsPassed ? t('lab.allPassed') : t('lab.somePassed', { passed: passedCount, total: totalCount }) }}
        </p>
        <p v-else-if="activeResult && activeResult.ok" class="text-ui font-bold">
          {{ t('lab.somePassed', { passed: passedCount, total: totalCount }) }}
        </p>

        <div v-if="!isSql && activeResult && !activeResult.ok && !activeResult.timedOut && activeResult.error" class="flex items-start gap-2 rounded-lg border border-edge bg-problem px-3 py-2 text-ui">
          <CircleAlert :size="15" :stroke-width="2" class="mt-0.5 shrink-0" aria-hidden="true" />
          <div class="min-w-0">
            <p class="font-bold">{{ t('lab.errorTitle') }}</p>
            <p class="mt-0.5 break-words font-mono text-label">{{ activeResult.error }}</p>
          </div>
        </div>

        <ul v-if="activeResult && activeResult.checks.length" class="space-y-2.5">
          <li v-for="(check, i) in activeResult.checks" :key="i" class="flex items-start gap-3 rounded-xl border border-line bg-raised px-4 py-3 text-ui">
            <span class="tile size-5 !rounded-md" :class="check.pass ? 'bg-done' : 'bg-problem'">
              <component :is="check.pass ? Check : X" :size="12" :stroke-width="3" :aria-label="check.pass ? t('lab.pass') : t('lab.fail')" />
            </span>
            <div class="min-w-0 flex-1">
              <p>{{ check.labelKey ? t(check.labelKey, check.labelParams) : check.label }}</p>
              <p v-if="!check.pass" class="mt-0.5 break-words font-mono text-label text-muted">
                {{ t('lab.expected') }}: {{ JSON.stringify(check.expected) }} · {{ t('lab.actual') }}: {{ JSON.stringify(check.actual) }}
              </p>
            </div>
          </li>
        </ul>
      </div>
      </template>
    </div>
  </UiSheet>
</template>
