<script setup lang="ts">
import { splitTitleSegments } from '~/utils/titleSegments'

const props = defineProps<{ text: string }>()
const segments = computed(() => splitTitleSegments(props.text))
</script>

<template><template v-for="(seg, i) in segments" :key="i"><code v-if="seg.code" class="rounded border border-line bg-line-soft px-1 font-mono text-[0.85em]">{{ seg.text }}</code><template v-else>{{ seg.text }}</template></template></template>
