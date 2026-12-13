<script setup lang="ts">
import { LESSON_DIAGRAMS } from '~/utils/lessonDiagrams'

// A figure inside lesson text. The lesson writes a fence named `diagram` with a figure id
// as its body (see ~/utils/lessonDiagrams); the drawing itself is plain SVG made ahead of
// time, so nothing is loaded or measured in the browser, and it renders on the server too.
const props = defineProps<{ id: string }>()

const { lang, t } = useLanguage()
const figure = computed(() => LESSON_DIAGRAMS[props.id.trim()])
</script>

<template>
  <figure v-if="figure" class="not-prose my-5 rounded-lg border border-line bg-sheet p-4" role="group">
    <!-- The drawing never shrinks below 1.15x its own size (text stays at 12px or more); on a
         narrow screen the box scrolls sideways instead. -->
    <div class="scrollbar-thin overflow-x-auto">
      <div
        class="mx-auto"
        role="img"
        :aria-label="figure.alt[lang] ?? figure.alt.en"
        :style="{ minWidth: `${Math.round(figure.width * 1.15)}px`, maxWidth: `${Math.round(figure.width * 1.6)}px` }"
        v-html="figure.svg"
      />
    </div>
  </figure>
  <p v-else class="not-prose my-5 text-ui text-problem-ink" role="alert">{{ t('code.diagramError') }}: {{ id }}</p>
</template>
