<script setup lang="ts">
withDefaults(defineProps<{ tone?: 'neutral' | 'action' | 'done' | 'tutor' | 'note' | 'problem' | 'orange' | 'blue' }>(), { tone: 'neutral' })

// Spelled out so Tailwind finds each class name and keeps it in the build.
const TONES = {
  neutral: 'tag-neutral',
  action: 'tag-action',
  done: 'tag-done',
  tutor: 'tag-tutor',
  note: 'tag-note',
  problem: 'tag-problem',
  orange: 'tag-orange',
  blue: 'tag-blue'
}
</script>

<template>
  <span class="tag" :class="TONES[tone]"><slot /></span>
</template>
