<script setup lang="ts">
import type { OutlineEntry } from '~/composables/useLessonOutline'

defineProps<{ entries: OutlineEntry[]; activeId: string | null }>()
defineEmits<{ jump: [id: string] }>()
const { t } = useLanguage()
</script>

<template>
  <nav :aria-label="t('lesson.onThisPage')">
    <ul>
      <li v-for="entry in entries" :key="entry.id">
        <a
          :href="`#${entry.id}`"
          class="block rounded-[4px] py-1 pr-2 text-[12.8px] leading-[1.45] transition-colors [@media(pointer:coarse)]:py-2.5"
          :class="[
            entry.level === 3 ? 'pl-6' : 'pl-0',
            entry.id === activeId ? 'font-bold text-ink' : 'text-ink-2 hover:text-ink'
          ]"
          :aria-current="entry.id === activeId ? 'location' : undefined"
          @click.prevent="$emit('jump', entry.id)"
        >
          <span :class="entry.id === activeId ? 'term' : ''">{{ entry.text }}</span>
        </a>
      </li>
    </ul>
  </nav>
</template>
