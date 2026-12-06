<script setup lang="ts">
// "Today" holds two views of your own progress.
const route = useRoute()
const { t } = useLanguage()

const tabs = computed(() => [
  { to: '/dashboard', label: t('shell.overview') },
  { to: '/my-courses', label: t('dashboard.navMyCourses') }
])
</script>

<template>
  <nav class="flex gap-1.5" :aria-label="t('shell.today')">
    <NuxtLink
      v-for="tab in tabs"
      :key="tab.to"
      :to="tab.to"
      class="nav-tab"
      :class="{ 'nav-tab-active': route.path === tab.to }"
      :aria-current="route.path === tab.to ? 'page' : undefined"
    >
      {{ tab.label }}
    </NuxtLink>
  </nav>
</template>
