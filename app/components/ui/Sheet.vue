<script setup lang="ts">
// A static paper panel: hairline edge and a soft shadow. It never carries the
// hard "press" shadow — that is reserved for things you can act on.
withDefaults(defineProps<{ as?: string; flush?: boolean }>(), { as: 'div', flush: false })
</script>

<template>
  <component :is="as" class="sheet" :class="{ 'p-4 sm:p-5': !flush }">
    <slot />
  </component>
</template>
