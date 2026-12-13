<script setup lang="ts">
import { Check, Code2, Database, ListChecks, Play } from '@lucide/vue'

/** One lab in a list: what kind it is, its name, and where the learner stands. */
const props = withDefaults(
  defineProps<{
    kind: 'code' | 'sql' | 'quiz' | 'predict'
    title: string
    meta?: string
    status?: 'todo' | 'done'
    to?: string
  }>(),
  { meta: undefined, status: 'todo', to: undefined }
)

const ICONS = { code: Code2, sql: Database, quiz: ListChecks, predict: Play }
</script>

<template>
  <component :is="to ? 'NuxtLink' : 'div'" :to="to" class="lab-card" :class="{ 'lab-card-done': status === 'done' }">
    <span class="lab-card-icon">
      <Check v-if="status === 'done'" :size="18" :stroke-width="2.5" aria-hidden="true" />
      <component :is="ICONS[props.kind]" v-else :size="18" :stroke-width="2" aria-hidden="true" />
    </span>
    <span class="min-w-0 flex-1">
      <span class="block truncate text-ui font-semibold text-ink">{{ title }}</span>
      <span v-if="meta" class="t-caption block truncate">{{ meta }}</span>
    </span>
    <slot name="end" />
  </component>
</template>
