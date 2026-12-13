<script setup lang="ts">
const props = withDefaults(defineProps<{ value: number; size?: number; label: string }>(), { size: 56 })
const stroke = 5
const r = computed(() => (props.size - stroke) / 2)
const circ = computed(() => 2 * Math.PI * r.value)
const clamped = computed(() => Math.min(100, Math.max(0, props.value)))
</script>

<template>
  <span class="relative inline-grid place-items-center" :style="{ width: `${size}px`, height: `${size}px` }" role="progressbar" :aria-label="label" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="clamped">
    <svg :width="size" :height="size" class="-rotate-90" aria-hidden="true">
      <circle class="ring-track" fill="none" :stroke-width="stroke" :cx="size / 2" :cy="size / 2" :r="r" />
      <circle class="ring-fill" fill="none" stroke-linecap="round" :stroke-width="stroke" :cx="size / 2" :cy="size / 2" :r="r" :stroke-dasharray="circ" :stroke-dashoffset="circ * (1 - clamped / 100)" />
    </svg>
    <span class="absolute text-label font-bold tabular-nums">{{ Math.round(clamped) }}%</span>
  </span>
</template>
