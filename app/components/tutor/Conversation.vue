<script setup lang="ts">
import { BookOpen, Send, Sparkles } from '@lucide/vue'

const emit = defineEmits<{ followReference: [] }>()

const { exchanges, ask } = useChatAsk()
const { t } = useLanguage()

// Shared so a half-typed question survives the panel changing shape between
// the docked column and the sheet.
const question = useState('tutor-draft', () => '')
const scrollEl = ref<HTMLElement | null>(null)
const inputEl = ref<HTMLTextAreaElement | null>(null)

function scrollToBottom() {
  scrollEl.value?.scrollTo({ top: scrollEl.value.scrollHeight, behavior: 'smooth' })
}

watch(exchanges, () => nextTick(scrollToBottom), { deep: true })

onMounted(() => nextTick(() => {
  scrollToBottom()
  inputEl.value?.focus({ preventScroll: true })
}))

async function submit() {
  const q = question.value
  if (!q.trim()) return
  question.value = ''
  await ask(q)
}

function onEnter(event: KeyboardEvent) {
  // Thai and other input methods use Enter to commit composed text.
  if (event.isComposing) return
  event.preventDefault()
  submit()
}
</script>

<template>
  <div class="flex h-full min-h-0 flex-col">
    <div ref="scrollEl" class="scrollbar-thin min-h-0 flex-1 space-y-5 overflow-y-auto p-4" aria-live="polite">
      <div v-if="!exchanges.length" class="rounded-lg border border-line bg-raised p-4">
        <p class="text-ui font-bold">{{ t('aiAssistant.welcomeTitle') }}</p>
        <p class="mt-2 font-reading text-sm leading-relaxed text-ink-2">{{ t('aiAssistant.welcomeBody') }}</p>
      </div>

      <div v-for="exchange in exchanges" :key="exchange.id" class="space-y-3">
        <p class="ml-auto w-fit max-w-[88%] whitespace-pre-wrap break-words rounded-lg border border-edge bg-raised px-3 py-2 font-reading text-sm">
          {{ exchange.question }}
        </p>

        <div class="flex gap-2.5">
          <span class="tile size-7 bg-tutor" aria-hidden="true"><Sparkles :size="13" :stroke-width="2" /></span>
          <div class="min-w-0 flex-1 pt-1">
            <div v-if="exchange.pending" role="status" :aria-label="t('aiAssistant.waitingForAnswer')">
              <UiSkeleton :lines="3" />
            </div>
            <p v-else-if="exchange.error" class="rounded-lg bg-problem px-3 py-2 text-ui" role="alert">{{ exchange.error }}</p>
            <template v-else>
              <p class="whitespace-pre-wrap break-words font-reading text-sm leading-relaxed">{{ exchange.answer }}</p>

              <!-- Citations sit under the answer as margin notes. -->
              <div v-if="exchange.references.length" class="mt-3">
                <p class="mb-1.5 text-label font-bold uppercase tracking-wider text-muted">{{ t('aiAssistant.referencesLabel') }}</p>
                <ul class="space-y-1.5">
                  <li v-for="reference in exchange.references" :key="reference.lessonId">
                    <NuxtLink
                      :to="`/courses/${reference.lessonId}`"
                      class="flex items-start gap-2 rounded-r-lg border-l-[3px] border-edge bg-tutor/50 px-2.5 py-2 text-label transition-colors hover:bg-tutor"
                      @click="emit('followReference')"
                    >
                      <BookOpen :size="13" :stroke-width="2" class="mt-0.5 shrink-0" aria-hidden="true" />
                      <span class="min-w-0">
                        <span class="block font-bold">{{ reference.lessonTitle }}</span>
                        <span class="block text-ink-2">{{ reference.courseTitle }}</span>
                      </span>
                    </NuxtLink>
                  </li>
                </ul>
              </div>
            </template>
          </div>
        </div>
      </div>
    </div>

    <form class="flex shrink-0 items-end gap-2 border-t border-line p-3" @submit.prevent="submit">
      <textarea
        ref="inputEl"
        v-model="question"
        rows="2"
        :aria-label="t('aiAssistant.placeholder')"
        :placeholder="t('aiAssistant.placeholder')"
        class="field resize-none !text-base sm:!text-sm"
        @keydown.enter.exact="onEnter"
      />
      <UiButton type="submit" icon class="bg-tutor" :disabled="!question.trim()" :aria-label="t('aiAssistant.send')">
        <Send :size="15" :stroke-width="2" />
      </UiButton>
    </form>
  </div>
</template>
