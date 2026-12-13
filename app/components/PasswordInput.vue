<script setup lang="ts">
import { Eye, EyeOff } from '@lucide/vue'

// Validation is left to the form (it sets `invalid` and shows the message), so
// the input carries no native `required`/`minlength` bubbles.
const props = withDefaults(defineProps<{
  modelValue: string
  autocomplete: 'current-password' | 'new-password'
  id?: string
  describedBy?: string
  invalid?: boolean
}>(), {
  id: undefined,
  describedBy: undefined,
  invalid: false
})

defineEmits<{ 'update:modelValue': [value: string]; blur: [] }>()

const { t } = useLanguage()

const visible = ref(false)
</script>

<template>
  <div class="relative">
    <input
      :id="props.id"
      :value="props.modelValue"
      :type="visible ? 'text' : 'password'"
      :autocomplete="props.autocomplete"
      class="field !pr-10"
      :aria-invalid="props.invalid || undefined"
      :aria-describedby="props.describedBy"
      @input="$emit('update:modelValue', ($event.target as HTMLInputElement).value)"
      @blur="$emit('blur')"
    >
    <button
      type="button"
      class="absolute inset-y-0 right-0 flex items-center px-3 text-muted transition-colors hover:text-ink-2 focus-visible:text-ink"
      :aria-label="visible ? t('auth.hidePassword') : t('auth.showPassword')"
      :aria-pressed="visible"
      @click="visible = !visible"
    >
      <component :is="visible ? EyeOff : Eye" :size="16" :stroke-width="1.75" aria-hidden="true" />
    </button>
  </div>
</template>
