<script setup lang="ts">
// The learner's left rail (desktop only): the same sections as the top bar, in two groups,
// so the top bar can stay light. Items come from the managed menu via useShellNav.
const nav = useShellNav()
const { t } = useLanguage()
const learn = computed(() => nav.value.filter((i) => i.to !== '/admin'))
const manage = computed(() => nav.value.filter((i) => i.to === '/admin'))
</script>

<template>
  <aside class="rail" :aria-label="t('shell.primaryNav')">
    <p class="rail-group">{{ t('shell.railLearn') }}</p>
    <NuxtLink v-for="item in learn" :key="item.to" :to="item.to" class="rail-item" :class="{ 'rail-item-active': item.active }" :aria-current="item.current ?? (item.active ? 'true' : undefined)">
      <component :is="item.icon" :size="18" :stroke-width="2" aria-hidden="true" />
      <span class="truncate">{{ item.label }}</span>
    </NuxtLink>
    <template v-if="manage.length">
      <p class="rail-group">{{ t('shell.railManage') }}</p>
      <NuxtLink v-for="item in manage" :key="item.to" :to="item.to" class="rail-item" :class="{ 'rail-item-active': item.active }">
        <component :is="item.icon" :size="18" :stroke-width="2" aria-hidden="true" />
        <span class="truncate">{{ item.label }}</span>
      </NuxtLink>
    </template>
  </aside>
</template>
