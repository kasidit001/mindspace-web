<script setup lang="ts">
import { CheckCircle2, Copy } from '@lucide/vue'

// Overrides @nuxtjs/mdc's default <ProsePre> to render code as a sheet laid
// on the page: a caption bar with the filename and a Copy button, then the
// code. It follows the page theme, like every other sheet. Auto-picked up
// because it lives at ~/components/mdc/ProsePre.vue (see @nuxtjs/mdc's
// component-override convention).
const props = withDefaults(
  defineProps<{
    code?: string
    language?: string | null
    filename?: string | null
    highlights?: number[]
    meta?: string | null
    class?: string | null
  }>(),
  {
    code: '',
    language: null,
    filename: null,
    highlights: () => [],
    meta: null,
    class: null
  }
)

const { t } = useLanguage()

const copied = ref(false)
let resetTimer: ReturnType<typeof setTimeout> | null = null

async function copy() {
  try {
    await navigator.clipboard.writeText(props.code)
    copied.value = true
    if (resetTimer) clearTimeout(resetTimer)
    resetTimer = setTimeout(() => {
      copied.value = false
    }, 1500)
  } catch {
    // Clipboard API unavailable (e.g. insecure context) — fail silently.
  }
}
</script>

<template>
  <!-- ```mermaid fences render as an actual diagram, not as code text.
       ClientOnly because mermaid needs the DOM to lay itself out. -->
  <ClientOnly v-if="language === 'mermaid'">
    <MermaidDiagram :code="code" />
    <template #fallback>
      <div class="skeleton my-5 h-32" />
    </template>
  </ClientOnly>

  <div v-else class="not-prose my-5 overflow-hidden rounded-lg border border-line bg-sheet text-ink">
    <div class="flex min-h-10 items-center gap-2.5 border-b border-line py-1 pl-3.5 pr-1.5">
      <span class="truncate font-mono text-label text-muted">{{ filename || language || 'text' }}</span>
      <UiButton variant="quiet" size="sm" class="ml-auto shrink-0" @click="copy">
        <component :is="copied ? CheckCircle2 : Copy" :size="13" :stroke-width="1.75" aria-hidden="true" />
        <span aria-live="polite">{{ copied ? t('code.copied') : t('code.copy') }}</span>
      </UiButton>
    </div>

    <pre
      :class="[$props.class, 'scrollbar-thin overflow-x-auto p-3.5 font-mono text-ui leading-relaxed']"
    ><slot /></pre>
  </div>
</template>
