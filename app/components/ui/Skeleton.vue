<script setup lang="ts">
withDefaults(defineProps<{ lines?: number }>(), { lines: 3 })
// Uneven widths read as text rather than as a stack of identical bars.
const WIDTHS = ['100%', '92%', '76%', '88%', '64%']
</script>

<template>
  <div class="space-y-2.5" aria-hidden="true">
    <div
      v-for="i in lines"
      :key="i"
      class="skeleton h-3.5"
      :style="{ width: WIDTHS[(i - 1) % WIDTHS.length], animationDelay: `${i * 80}ms` }"
    />
  </div>
</template>
