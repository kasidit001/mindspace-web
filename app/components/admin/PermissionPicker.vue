<script setup lang="ts">
import { PERMISSIONS, permKey, type Permission } from '~/types/admin'

// A checkbox per permission. `lockedOff` marks the ones the editor may not hand out because
// they do not hold them (the API enforces the same rule); `disabled` locks the whole list.
const props = defineProps<{ modelValue: string[]; disabled?: boolean; lockedOff?: (p: Permission) => boolean }>()
const emit = defineEmits<{ 'update:modelValue': [value: string[]] }>()
const { t } = useLanguage()

function toggle(p: Permission) {
  const next = new Set(props.modelValue)
  if (next.has(p)) next.delete(p)
  else next.add(p)
  emit('update:modelValue', PERMISSIONS.filter((x) => next.has(x)))
}
</script>

<template>
  <ul class="grid gap-2 sm:grid-cols-2">
    <li v-for="p in PERMISSIONS" :key="p">
      <label
        class="flex items-start gap-2.5 rounded-lg border border-line px-3 py-2"
        :class="disabled || lockedOff?.(p) ? 'opacity-60' : 'cursor-pointer hover:bg-line-soft'"
      >
        <input
          type="checkbox"
          class="mt-1"
          :checked="modelValue.includes(p)"
          :disabled="disabled || (lockedOff?.(p) && !modelValue.includes(p))"
          @change="toggle(p)"
        >
        <span class="min-w-0">
          <span class="block font-medium">{{ t(`admin.perm.${permKey(p)}`) }}</span>
          <span class="text-label text-muted">{{ t(`admin.permHelp.${permKey(p)}`) }}</span>
        </span>
      </label>
    </li>
  </ul>
</template>
