<script setup lang="ts">
// The reference's course-tree folder: a flat colored folder with a darker
// edge. `tone` picks one of its nine hues; `index` cycles through them so a
// list of modules gets the same rotating palette.
const props = withDefaults(defineProps<{ tone?: number; size?: number }>(), { tone: 0, size: 22 })

const TONES = [
  ['#d5b07a', '#a4824e'], // sand
  ['#3fa456', '#2a7a3d'], // green
  ['#7c63d0', '#5a43a6'], // violet
  ['#e8834d', '#b8602f'], // orange
  ['#2f86ce', '#1f63a0'], // blue
  ['#2a9d8f', '#1d7066'], // teal
  ['#d9577a', '#a83a58'], // rose
  ['#64728a', '#434e61'], // slate
  ['#8c9a3c', '#626d26'] // olive
] as const

const colors = computed(() => TONES[((props.tone % TONES.length) + TONES.length) % TONES.length]!)
</script>

<template>
  <svg class="folder shrink-0" :width="size" :height="size * 0.8" viewBox="0 0 22 18" aria-hidden="true">
    <path
      d="M2 3.4C2 2.6 2.6 2 3.4 2h4.6c.4 0 .8.2 1 .5l1 1.3c.2.3.6.5 1 .5h7.2c.8 0 1.4.6 1.4 1.4v8.4c0 .8-.6 1.4-1.4 1.4H3.4C2.6 15.5 2 14.9 2 14.1z"
      :fill="colors[0]"
      :stroke="colors[1]"
      stroke-width="1.1"
      stroke-linejoin="round"
    />
    <path d="M2.4 6.4h17.2" fill="none" :stroke="colors[1]" stroke-width="1.1" stroke-opacity=".55" />
  </svg>
</template>
