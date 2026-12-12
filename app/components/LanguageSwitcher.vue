<script setup lang="ts">
import { Check, ChevronDown, Globe } from '@lucide/vue'

// A globe button that opens a small menu of languages, like the reference's.
const { lang, setLang, t } = useLanguage()
const OPTIONS = [
  { code: 'en', name: 'English', native: 'English' },
  { code: 'th', name: 'Thai', native: 'ไทย' }
] as const
</script>

<template>
  <UiMenu>
    <template #trigger="{ attrs, toggle, open }">
      <button
        v-bind="attrs"
        type="button"
        class="glass inline-flex h-[34px] items-center gap-[7px] pl-[11px] pr-[9px] text-[12.5px] font-bold uppercase max-sm:hidden"
        :aria-label="t('nav.language')"
        @click="toggle"
      >
        <Globe :size="15" :stroke-width="2" aria-hidden="true" />
        {{ lang }}
        <ChevronDown :size="13" :stroke-width="2" class="text-muted transition-transform duration-[250ms]" :class="{ 'rotate-180': open }" aria-hidden="true" />
      </button>
    </template>

    <template #default="{ close }">
      <p class="mx-1.5 mb-2 border-b border-line pb-2 text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-muted">{{ t('nav.language') }}</p>
      <button
        v-for="option in OPTIONS"
        :key="option.code"
        type="button"
        class="mt-1.5 flex w-full items-center gap-3 rounded-[9px] border-[1.3px] px-2 py-1.5 text-left"
        :class="lang === option.code ? 'border-ink bg-action shadow-[1.5px_2px_0_rgb(var(--drop))]' : 'border-transparent hover:bg-line-soft'"
        :lang="option.code"
        :aria-pressed="lang === option.code"
        @click="setLang(option.code); close()"
      >
        <span class="tile size-[30px] !rounded-[7px] text-[11px] font-extrabold uppercase" :class="lang === option.code ? 'bg-action' : 'bg-raised text-ink-2'">{{ option.code }}</span>
        <span class="flex min-w-0 flex-1 flex-col">
          <b class="text-[12.5px] font-bold uppercase tracking-[0.02em]">{{ option.code }}</b>
          <span class="text-[11px] font-medium text-muted">{{ option.native }}</span>
        </span>
        <Check v-if="lang === option.code" :size="14" :stroke-width="2.5" aria-hidden="true" />
      </button>
    </template>
  </UiMenu>
</template>
