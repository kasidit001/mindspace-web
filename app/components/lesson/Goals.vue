<script setup lang="ts">
// "You'll learn", the reference's checklist card, reworked for what a lesson
// asks of you: read it, pass its lab if it has one, and mark it done.
defineProps<{ done: boolean; allowed: boolean; hasLab: boolean; labPassed: boolean }>()
defineEmits<{ complete: [] }>()
const { t } = useLanguage()
</script>

<template>
  <section class="card bg-paper-2 px-4 pb-3 pt-[13px]">
    <h2 class="eyebrow !text-[12.5px]">{{ t('lesson.checklist') }}</h2>
    <ul class="mt-[9px]">
      <li v-for="goal in [
        { key: 'goalRead', hit: done },
        ...(hasLab ? [{ key: 'goalLab', hit: labPassed }] : []),
        { key: 'goalMark', hit: done }
      ]" :key="goal.key" class="flex items-start py-1 text-[12px] leading-[1.45] transition-colors duration-300" :class="goal.hit ? 'text-ink' : 'text-muted'">
        <span class="check mr-2.5 mt-px" :class="{ 'check-on': goal.hit }" aria-hidden="true">
          <svg v-if="goal.hit" viewBox="0 0 16 16" width="11" height="11"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
        </span>
        {{ t(`lesson.${goal.key}`) }}
      </li>
    </ul>
    <LessonCompletion class="mt-3" block :done="done" :allowed="allowed" @complete="$emit('complete')" />
  </section>
</template>
