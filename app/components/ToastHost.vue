<script setup lang="ts">
import { Check, Info, X } from '@lucide/vue'

const { toasts, dismiss } = useToast()
const { t } = useLanguage()
const icon = { success: Check, error: X, info: Info } as const
const tone = { success: 'bg-done', error: 'bg-problem', info: 'bg-raised' } as const
</script>

<template>
  <div class="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2 sm:bottom-6 sm:right-6" aria-live="polite" role="status">
    <TransitionGroup name="toast">
      <div
        v-for="toast in toasts"
        :key="toast.id"
        class="pointer-events-auto flex items-center gap-3 rounded-xl border border-edge px-4 py-3 text-ui font-bold text-ink shadow-pop"
        :class="tone[toast.kind]"
      >
        <component :is="icon[toast.kind]" :size="16" :stroke-width="3" class="shrink-0" aria-hidden="true" />
        <span class="min-w-0 flex-1">{{ toast.message }}</span>
        <button type="button" class="shrink-0 rounded p-0.5 opacity-60 transition-opacity hover:opacity-100" :aria-label="t('toast.dismiss')" @click="dismiss(toast.id)">
          <X :size="14" :stroke-width="2.5" aria-hidden="true" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.toast-enter-active, .toast-leave-active { transition: opacity 0.25s ease, transform 0.25s ease; }
.toast-enter-from { opacity: 0; transform: translateY(12px) scale(0.98); }
.toast-leave-to { opacity: 0; transform: translateX(16px); }
@media (prefers-reduced-motion: reduce) {
  .toast-enter-active, .toast-leave-active { transition: opacity 0.01s; }
  .toast-enter-from, .toast-leave-to { transform: none; }
}
</style>
