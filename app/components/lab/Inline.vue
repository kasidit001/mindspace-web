<script setup lang="ts">
// Renders `backtick` spans as <code> without v-html, so authored text can never inject markup.
const props = defineProps<{ text: string }>()
const parts = computed(() => props.text.split(/(`[^`]+`)/g).filter(Boolean).map((s) => (s.length > 1 && s.startsWith('`') && s.endsWith('`') ? { code: true, s: s.slice(1, -1) } : { code: false, s })))
</script>

<template>
  <span><template v-for="(p, i) in parts" :key="i"><code v-if="p.code" class="rounded border border-line bg-raised px-1 py-0.5 font-mono text-[0.9em]">{{ p.s }}</code><template v-else>{{ p.s }}</template></template></span>
</template>
