<script setup lang="ts">
// Learner pages (home, catalog, course, practice, map): top bar, a 230px left rail from the
// desktop breakpoint, and the page. Below that the rail hides and the top bar's drawer takes over.
const tutorOpen = useChatDrawerOpen()
</script>

<template>
  <div class="min-h-app">
    <ShellHeader />
    <div class="flex">
      <ShellSideRail class="hidden desk:flex" />
      <main
        id="main-content"
        tabindex="-1"
        class="min-w-0 flex-1 transition-[padding] duration-300 ease-out focus:outline-none"
        :class="{ 'desk:pr-[var(--tutor-w)]': tutorOpen }"
      >
        <slot />
      </main>
    </div>
  </div>
</template>
