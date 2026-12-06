<script setup lang="ts">
// Renders a ```mermaid fenced code block as an actual SVG diagram, instead of
// as highlighted code text. Used by ProsePre.vue, which special-cases
// language === 'mermaid' to render this component with the raw source
// instead of its usual terminal-card code display.
//
// Client-only: mermaid measures text via the DOM to lay out the diagram, so
// this can't run during SSR. The parent wraps us in <ClientOnly>.
const props = defineProps<{
  code: string
}>()

const { theme } = useTheme()
const { t } = useLanguage()

const containerRef = ref<HTMLElement | null>(null)
const errorMessage = ref<string | null>(null)

// One counter shared across every diagram on the page — mermaid.render needs
// a unique id per call, and multiple lessons/diagrams can be mounted at once.
let instanceId = 0

/** Mermaid computes colors itself, so it needs real values, not var(). Read
 *  the current theme's tokens off the root element. */
function themeVariables(dark: boolean) {
  const styles = getComputedStyle(document.documentElement)
  const color = (name: string) => `rgb(${styles.getPropertyValue(`--${name}`).trim().split(/\s+/).join(', ')})`
  return {
    darkMode: dark,
    background: color('sheet'),
    primaryColor: color('raised'),
    primaryTextColor: color('ink'),
    primaryBorderColor: color('edge'),
    secondaryColor: color('action'),
    tertiaryColor: color('paper'),
    lineColor: color('edge'),
    textColor: color('ink'),
    // Left alone this derives from secondaryColor, and periwinkle means "you are here".
    edgeLabelBackground: color('sheet'),
    noteBkgColor: color('note'),
    noteTextColor: color('ink'),
    noteBorderColor: color('edge')
  }
}

async function draw() {
  if (!containerRef.value) return
  errorMessage.value = null

  try {
    const { default: mermaid } = await import('mermaid')
    mermaid.initialize({
      startOnLoad: false,
      theme: 'base',
      themeVariables: themeVariables(document.documentElement.classList.contains('dark')),
      securityLevel: 'strict',
      fontFamily: 'inherit'
    })

    instanceId += 1
    const id = `mermaid-${Date.now()}-${instanceId}`
    const { svg } = await mermaid.render(id, props.code.trim())
    if (containerRef.value) containerRef.value.innerHTML = svg
  } catch (err) {
    // Malformed diagram source shouldn't take down the whole lesson page —
    // show the raw source as a fallback instead.
    errorMessage.value = err instanceof Error ? err.message : 'Failed to render diagram'
  }
}

onMounted(draw)
watch(() => [props.code, theme.value], draw)
</script>

<template>
  <div class="not-prose my-5 overflow-x-auto rounded-lg border border-line bg-sheet p-4">
    <div ref="containerRef" class="flex justify-center [&_svg]:max-w-full" />
    <div v-if="errorMessage" class="space-y-2">
      <p class="text-ui text-problem-ink" role="alert">{{ t('code.diagramError') }}: {{ errorMessage }}</p>
      <pre class="overflow-x-auto rounded-md bg-paper p-3 font-mono text-label">{{ code }}</pre>
    </div>
  </div>
</template>
