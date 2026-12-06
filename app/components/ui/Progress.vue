<script setup lang="ts">
const props = withDefaults(
  defineProps<{ value: number; max?: number; label: string; tone?: 'done' | 'action' }>(),
  { max: 100, tone: 'done' }
)

const percent = computed(() => (props.max > 0 ? Math.min(100, Math.max(0, (props.value / props.max) * 100)) : 0))
</script>

<template>
  <div
    class="meter"
    role="progressbar"
    :aria-label="label"
    aria-valuemin="0"
    :aria-valuemax="max"
    :aria-valuenow="value"
  >
    <div class="meter-fill" :class="[tone === 'done' ? 'bg-done' : 'bg-action', { 'border-r-0': percent === 0 || percent === 100 }]" :style="{ width: `${percent}%` }" />
  </div>
</template>
