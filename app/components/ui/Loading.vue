<script setup lang="ts">
import { LoaderCircle } from '@lucide/vue'

// The one "waiting for the API" indicator: spinner plus a short label, announced to screen readers.
withDefaults(defineProps<{ label?: string }>(), { label: undefined })
const { t } = useLanguage()
</script>

<template>
  <div class="flex items-center gap-2.5 text-sm text-muted" role="status" aria-live="polite">
    <LoaderCircle :size="16" :stroke-width="2" class="animate-spin" aria-hidden="true" />
    <span>{{ label ?? t('admin.loading') }}</span>
  </div>
</template>
