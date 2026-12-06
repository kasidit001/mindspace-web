<script setup lang="ts">
// Label + control + message. The slot receives the ids to put on the control
// so the label and error are announced with it.
const props = defineProps<{ label: string; hint?: string; error?: string }>()

const id = useId()
const messageId = `${id}-message`
const describedBy = computed(() => (props.error || props.hint ? messageId : undefined))
</script>

<template>
  <div>
    <label :for="id" class="mb-1.5 block text-label font-medium text-muted">{{ label }}</label>
    <slot :id="id" :described-by="describedBy" :invalid="!!error" />
    <p v-if="error || hint" :id="messageId" class="mt-1.5 text-label" :class="error ? 'text-problem-ink' : 'text-muted'">
      {{ error || hint }}
    </p>
  </div>
</template>
