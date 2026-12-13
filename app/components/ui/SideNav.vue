<script setup lang="ts">
import type { Component } from 'vue'

export interface SideNavItem {
  key: string
  to: string
  label: string
  icon?: Component
  active?: boolean
}

defineProps<{ items: SideNavItem[]; title?: string; label: string }>()
</script>

<template>
  <nav class="side-nav" :aria-label="label">
    <p v-if="title" class="side-nav-title t-overline">{{ title }}</p>
    <NuxtLink
      v-for="item in items"
      :key="item.key"
      :to="item.to"
      class="side-item"
      :class="{ 'side-item-active': item.active }"
      :aria-current="item.active ? 'page' : undefined"
    >
      <component :is="item.icon" v-if="item.icon" :size="16" :stroke-width="2" aria-hidden="true" />
      <span class="truncate">{{ item.label }}</span>
    </NuxtLink>
  </nav>
</template>
