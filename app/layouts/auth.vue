<script setup lang="ts">
import { BookOpenCheck, Sparkles, TerminalSquare } from '@lucide/vue'

// Sign-in and sign-up frame: a quiet brand panel beside the form on wide screens,
// the form alone on narrow ones. Pages put only their card and footer link in the slot.
const { t } = useLanguage()
const points = [
  { icon: BookOpenCheck, title: 'auth.aside.p1Title', body: 'auth.aside.p1Body' },
  { icon: TerminalSquare, title: 'auth.aside.p2Title', body: 'auth.aside.p2Body' },
  { icon: Sparkles, title: 'auth.aside.p3Title', body: 'auth.aside.p3Body' }
] as const
</script>

<template>
  <div class="auth-split">
    <aside class="auth-aside">
      <NuxtLink to="/" class="w-fit rounded-lg" :aria-label="t('auth.aside.home')"><AppLogo /></NuxtLink>
      <div>
        <h2 class="h-page max-w-[18ch]">{{ t('auth.aside.headline') }}</h2>
        <ul class="mt-10 space-y-6">
          <li v-for="p in points" :key="p.title" class="flex gap-4">
            <span class="grid size-9 shrink-0 place-items-center rounded-lg border border-line bg-card text-action-ink">
              <component :is="p.icon" :size="17" :stroke-width="2" aria-hidden="true" />
            </span>
            <span>
              <span class="block text-ui font-semibold">{{ t(p.title) }}</span>
              <span class="t-caption mt-0.5 block max-w-[38ch] leading-relaxed">{{ t(p.body) }}</span>
            </span>
          </li>
        </ul>
      </div>
      <p class="t-caption">{{ t('auth.aside.footer') }}</p>
    </aside>

    <main id="main-content" tabindex="-1" class="flex focus:outline-none">
      <div class="auth-panel reveal">
        <NuxtLink to="/" class="mb-8 flex justify-center rounded-lg desk:hidden" :aria-label="t('auth.aside.home')"><AppLogo /></NuxtLink>
        <slot />
      </div>
    </main>
  </div>
</template>
