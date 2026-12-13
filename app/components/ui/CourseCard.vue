<script setup lang="ts">
import { Clock } from '@lucide/vue'
import type { TechId } from '~/utils/courseTech'

/** A catalog card: eyebrow, title, level bars, blurb, then a divider strip with the technology,
 *  length and a Start / Continue button (progress replaces the length once started). */
const props = withDefaults(
  defineProps<{
    to: string
    tech: TechId
    title: string
    level: string
    /** 1-3, drives the level bars. */
    levelRank?: 1 | 2 | 3
    description?: string
    eyebrow?: string
    tags?: string[]
    lessons: string
    duration?: string
    /** 0-100. The progress strip shows once the learner has started (percent > 0). */
    percent?: number
    actionLabel?: string
    continueLabel?: string
    disabled?: boolean
  }>(),
  { levelRank: 1, description: undefined, eyebrow: undefined, tags: () => [], duration: undefined, percent: 0, actionLabel: 'Start', continueLabel: 'Continue', disabled: false }
)
</script>

<template>
  <NuxtLink :to="to" class="cc" :class="{ 'pointer-events-none opacity-60': disabled }" :aria-disabled="disabled || undefined">
    <div class="cc-body">
      <div class="flex items-start justify-between gap-4">
        <div class="flex min-w-0 flex-col gap-2">
          <span v-if="eyebrow" class="cc-eyebrow">{{ eyebrow }}</span>
          <h3 class="cc-title">{{ title }}</h3>
          <p class="flex items-center gap-2 text-[14px] font-extrabold text-ink">
            <span class="level-bars" aria-hidden="true"><i v-for="n in 3" :key="n" :class="{ on: n <= levelRank }" /></span>
            {{ level }}
          </p>
        </div>
        <TechLogo :tech="tech" :size="64" :rounded="false" class="shrink-0 !rounded-2xl" />
      </div>
      <p v-if="description" class="cc-desc line-clamp-3">{{ description }}</p>
      <ul v-if="tags.length" class="mt-auto flex flex-wrap gap-1.5 pt-1">
        <li v-for="tag in tags.slice(0, 3)" :key="tag" class="t-caption rounded-md bg-line-soft px-1.5 py-0.5">{{ tag }}</li>
      </ul>
    </div>
    <div class="cc-foot">
      <template v-if="props.percent > 0">
        <UiProgress class="flex-1" :value="props.percent" :label="title" />
        <span class="w-9 text-right text-label font-bold tabular-nums text-muted">{{ props.percent }}%</span>
        <span class="btn btn-primary btn-sm">{{ continueLabel }}</span>
      </template>
      <template v-else>
        <span class="t-caption flex flex-1 flex-wrap items-center gap-x-3">
          <span>{{ lessons }}</span>
          <span v-if="duration" class="inline-flex items-center gap-1"><Clock :size="12" :stroke-width="2" aria-hidden="true" />{{ duration }}</span>
        </span>
        <span class="btn btn-sm">{{ actionLabel }}</span>
      </template>
    </div>
  </NuxtLink>
</template>
