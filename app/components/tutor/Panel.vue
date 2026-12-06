<script setup lang="ts">
import { X } from '@lucide/vue'

// Mounted once in app.vue, so the tutor can be opened — and its answers seen —
// from any page. Wide screens get a column docked beside the page (the layouts
// make room for it); smaller ones get a modal sheet.
const open = useChatDrawerOpen()
const route = useRoute()
const { t } = useLanguage()

const isDocked = useMediaQuery('(min-width: 1200px)')
const isPhone = useMediaQuery('(max-width: 767px)')
// Pages without the app frame have no header to sit under.
const top = computed(() => (route.meta.layout === false ? '0px' : 'var(--header-h)'))

// A sheet covers the page, so following a link has to get out of the way.
watch(() => route.fullPath, () => { if (!isDocked.value) open.value = false })
</script>

<template>
  <Transition name="dock">
    <aside
      v-if="isDocked && open"
      class="fixed bottom-0 right-0 z-20 flex w-[var(--tutor-w)] flex-col px-3.5 pb-3.5 pt-3"
      :style="{ top }"
      :aria-label="t('aiAssistant.title')"
      @keydown.esc="open = false"
    >
      <div class="card flex min-h-0 flex-1 flex-col overflow-hidden bg-paper-2">
      <header class="flex shrink-0 items-center gap-2 border-b border-line px-4 py-2.5">
        <h2 class="text-ui font-extrabold">{{ t('aiAssistant.title') }}</h2>
        <UiTag tone="tutor" class="min-w-0 truncate">{{ t('aiAssistant.groundedBadge') }}</UiTag>
        <UiButton variant="quiet" size="sm" icon class="ml-auto shrink-0" :aria-label="t('nav.closeAssistant')" @click="open = false">
          <X :size="15" :stroke-width="2" />
        </UiButton>
      </header>
      <TutorConversation class="min-h-0 flex-1" />
      </div>
    </aside>
  </Transition>

  <UiDrawer
    v-if="!isDocked"
    v-model="open"
    flush
    :side="isPhone ? 'bottom' : 'right'"
    :class="{ 'h-[85dvh]': isPhone }"
    :title="t('aiAssistant.title')"
  >
    <TutorConversation v-if="open" @follow-reference="open = false" />
  </UiDrawer>
</template>

<style scoped>
.dock-enter-active,
.dock-leave-active {
  transition: transform 0.3s cubic-bezier(0.2, 0.7, 0.2, 1);
}
.dock-enter-from,
.dock-leave-to {
  transform: translateX(100%);
}
</style>
