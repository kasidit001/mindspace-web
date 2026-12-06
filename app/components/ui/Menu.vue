<script setup lang="ts">
// A disclosure popover (not an ARIA "menu": its content is ordinary links and
// buttons, reached with Tab). Closes on Escape, outside click and navigation.
withDefaults(defineProps<{ align?: 'left' | 'right' }>(), { align: 'right' })

const open = ref(false)
const root = ref<HTMLElement | null>(null)
const panelId = useId()
const route = useRoute()

function close(restoreFocus = false) {
  if (!open.value) return
  open.value = false
  if (restoreFocus) root.value?.querySelector<HTMLElement>('[aria-controls]')?.focus()
}

function onPointerDown(event: PointerEvent) {
  if (!root.value?.contains(event.target as Node)) close()
}

watch(() => route.fullPath, () => close())
watch(open, (isOpen) => {
  if (!import.meta.client) return
  if (isOpen) document.addEventListener('pointerdown', onPointerDown)
  else document.removeEventListener('pointerdown', onPointerDown)
})
onBeforeUnmount(() => document.removeEventListener('pointerdown', onPointerDown))
</script>

<template>
  <div ref="root" class="relative" @keydown.esc.stop="close(true)">
    <slot
      name="trigger"
      :open="open"
      :attrs="{ 'aria-expanded': open, 'aria-controls': panelId }"
      :toggle="() => (open = !open)"
    />
    <div
      v-show="open"
      :id="panelId"
      class="pop absolute z-50 mt-2 w-64 p-3 text-ui"
      :class="align === 'right' ? 'right-0' : 'left-0'"
    >
      <slot :close="close" />
    </div>
  </div>
</template>
