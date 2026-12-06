<script setup lang="ts">
import type { Component } from 'vue'

// One shape for every empty and error screen: what happened, then what to do.
withDefaults(
  defineProps<{ title: string; body?: string; icon?: Component; tone?: 'empty' | 'error' }>(),
  { body: undefined, icon: undefined, tone: 'empty' }
)
</script>

<template>
  <div class="mx-auto flex max-w-sm flex-col items-center px-4 py-10 text-center" :role="tone === 'error' ? 'alert' : undefined">
    <span v-if="icon" class="tile mb-4 size-11" :class="tone === 'error' ? 'tag-problem' : 'tag-neutral'">
      <component :is="icon" :size="20" :stroke-width="1.75" aria-hidden="true" />
    </span>
    <p class="text-base font-bold">{{ title }}</p>
    <p v-if="body" class="mt-2 text-ui text-muted">{{ body }}</p>
    <div v-if="$slots.default" class="mt-5 flex flex-wrap justify-center gap-3">
      <slot />
    </div>
  </div>
</template>
