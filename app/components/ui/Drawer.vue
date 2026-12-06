<script setup lang="ts">
import { X } from '@lucide/vue'

// Built on the native <dialog>: the browser supplies the focus trap, Escape,
// inert background and focus restore.
const props = withDefaults(
  // `flush`: the content manages its own padding and scrolling.
  defineProps<{ modelValue: boolean; title: string; side?: 'left' | 'right' | 'bottom'; flush?: boolean }>(),
  { side: 'right', flush: false }
)
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()

// Spelled out so Tailwind finds each class name and keeps it in the build.
const SIDES = { left: 'drawer-left', right: 'drawer-right', bottom: 'drawer-bottom' }

const { t } = useLanguage()
const dialog = ref<HTMLDialogElement | null>(null)
const titleId = useId()

function sync() {
  const el = dialog.value
  if (!el) return
  if (props.modelValue && !el.open) el.showModal()
  else if (!props.modelValue && el.open) el.close()
}

onMounted(sync)
watch(() => props.modelValue, sync)
</script>

<template>
  <dialog
    ref="dialog"
    class="drawer"
    :class="SIDES[side]"
    :aria-labelledby="titleId"
    @close="emit('update:modelValue', false)"
    @click.self="emit('update:modelValue', false)"
  >
    <div class="flex h-full max-h-[inherit] flex-col">
      <header class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <h2 :id="titleId" class="truncate text-ui font-bold">{{ title }}</h2>
        <UiButton variant="quiet" size="sm" icon :aria-label="t('common.close')" @click="emit('update:modelValue', false)">
          <X :size="16" :stroke-width="2" />
        </UiButton>
      </header>
      <div class="min-h-0 flex-1" :class="flush ? 'overflow-hidden' : 'scrollbar-thin overflow-y-auto p-4'">
        <slot />
      </div>
    </div>
  </dialog>
</template>
