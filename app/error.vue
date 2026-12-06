<script setup lang="ts">
import { Compass, Unplug } from '@lucide/vue'
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()
const { t } = useLanguage()

const isNotFound = computed(() => props.error.statusCode === 404)

function retry() {
  clearError({ redirect: '/courses' })
}
</script>

<template>
  <div class="min-h-app flex flex-col items-center justify-center bg-paper px-6 text-center text-ink">
    <span class="tile size-16 !rounded-xl bg-action text-ink shadow-pop">
      <component :is="isNotFound ? Compass : Unplug" :size="28" :stroke-width="1.5" aria-hidden="true" />
    </span>

    <p class="mt-6 text-xs uppercase tracking-[0.2em] text-muted">
      {{ t('error.errorCode', { code: error.statusCode ?? 500 }) }}
    </p>
    <h1 class="mt-2 text-2xl font-bold tracking-tight">
      {{ isNotFound ? t('error.notFoundTitle') : t('error.genericTitle') }}
    </h1>
    <p class="mt-2 max-w-sm text-sm text-muted">
      {{ isNotFound ? t('error.notFoundBody') : t('error.genericBody') }}
    </p>

    <div class="mt-8 flex gap-3">
      <button
        type="button"
        class="btn btn-primary btn-md"
        @click="retry"
      >
        {{ isNotFound ? t('error.goToCourses') : t('error.reconnect') }}
      </button>
      <NuxtLink
        to="/"
        class="btn btn-secondary btn-md"
      >
        {{ t('error.home') }}
      </NuxtLink>
    </div>
  </div>
</template>
