<script setup lang="ts">
import { Eye, EyeOff } from '@lucide/vue'

const props = withDefaults(defineProps<{
  modelValue: string
  autocomplete: 'current-password' | 'new-password'
  error?: boolean
}>(), {
  error: false
})

defineEmits<{ 'update:modelValue': [value: string] }>()

const { t } = useLanguage()

const visible = ref(false)
</script>

<template>
  <div class="relative">
    <input
      :value="props.modelValue"
      :type="visible ? 'text' : 'password'"
      :autocomplete="props.autocomplete"
      required
      minlength="6"
      class="field !pr-10"
      :aria-invalid="error || undefined"
      @input="$emit('update:modelValue', ($event.target as HTMLInputElement).value)"
    >
    <button
      type="button"
      class="absolute inset-y-0 right-0 flex items-center px-3 text-muted transition-colors hover:text-ink-2"
      :aria-label="visible ? t('auth.hidePassword') : t('auth.showPassword')"
      tabindex="-1"
      @click="visible = !visible"
    >
      <component :is="visible ? EyeOff : Eye" :size="16" :stroke-width="1.75" />
    </button>
  </div>
</template>
