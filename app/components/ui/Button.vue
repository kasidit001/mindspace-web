<script setup lang="ts">
import { LoaderCircle } from '@lucide/vue'
import { NuxtLink } from '#components'

const props = withDefaults(
  defineProps<{
    variant?: 'primary' | 'secondary' | 'quiet' | 'danger'
    size?: 'sm' | 'md' | 'lg'
    to?: string
    type?: 'button' | 'submit'
    disabled?: boolean
    loading?: boolean
    block?: boolean
    /** Square button holding only an icon — pass an aria-label with it. */
    icon?: boolean
  }>(),
  { variant: 'secondary', size: 'md', to: undefined, type: 'button', disabled: false, loading: false, block: false, icon: false }
)

// Spelled out so Tailwind finds each class name and keeps it in the build.
const VARIANTS = { primary: 'btn-primary', secondary: 'btn-secondary', quiet: 'btn-quiet', danger: 'btn-danger' }
const SIZES = { sm: 'btn-sm', md: 'btn-md', lg: 'btn-lg' }

const inactive = computed(() => props.disabled || props.loading)
// A disabled link isn't a thing in HTML, so render a disabled button instead.
const isLink = computed(() => !!props.to && !inactive.value)
</script>

<template>
  <component
    :is="isLink ? NuxtLink : 'button'"
    :to="isLink ? to : undefined"
    :type="isLink ? undefined : type"
    :disabled="isLink ? undefined : inactive"
    :aria-busy="loading || undefined"
    class="btn"
    :class="[VARIANTS[variant], SIZES[size], { 'w-full': block, 'btn-icon': icon }]"
  >
    <LoaderCircle v-if="loading" :size="14" :stroke-width="2" class="animate-spin" aria-hidden="true" />
    <slot />
  </component>
</template>
