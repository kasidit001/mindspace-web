<script setup lang="ts">
// Shared brand mark: an ascending three-node path (learning progress, and
// connected knowledge) drawn in ink with a hard offset shadow, then the
// wordmark with the second half highlighted — the reference's treatment.
// `public/favicon.svg` mirrors the mark for the browser tab icon.
const { t } = useLanguage()

withDefaults(defineProps<{ size?: 'sm' | 'md'; compact?: boolean }>(), { size: 'md', compact: false })

const brand = computed(() => {
  const name = t('common.brand')
  const cut = Math.ceil(name.length / 2)
  return { head: name.slice(0, cut), tail: name.slice(cut) }
})
</script>

<template>
  <span class="inline-flex min-w-0 items-center" :class="size === 'sm' ? 'gap-[11px]' : 'gap-3'">
    <svg
      viewBox="0 0 24 24"
      class="shrink-0 text-ink"
      :class="size === 'sm' ? 'size-7' : 'size-9'"
      style="filter: drop-shadow(1px 1.5px 0 rgb(var(--ink) / 0.9))"
      aria-hidden="true"
    >
      <rect x="1.5" y="1.5" width="21" height="21" rx="5" fill="rgb(var(--action))" stroke="currentColor" stroke-width="1.5" />
      <path d="M6.5 17.5L12 12L17.5 6.5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" fill="none" />
      <circle cx="6.5" cy="17.5" r="1.9" fill="currentColor" />
      <circle cx="12" cy="12" r="1.9" fill="currentColor" />
      <circle cx="17.5" cy="6.5" r="2.3" fill="currentColor" />
    </svg>
    <!-- `compact` hides the wordmark on very narrow phones; it stays readable
         to screen readers. -->
    <span
      class="whitespace-nowrap font-extrabold"
      :class="[size === 'sm' ? 'text-[19px] max-[380px]:text-base' : 'text-xl', { 'max-[359px]:sr-only': compact }]"
      style="letter-spacing: -0.03em"
    >{{ brand.head }}<span class="brand-hl">{{ brand.tail }}</span></span>
  </span>
</template>
