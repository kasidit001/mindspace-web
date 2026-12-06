<script setup lang="ts">
// The frame for every page that scrolls as one document. The lesson reader
// uses layouts/course.vue, which adds the course tree.
const tutorOpen = useChatDrawerOpen()
</script>

<template>
  <div class="min-h-app">
    <ShellHeader />
    <!-- On wide screens the tutor docks beside the page instead of covering it. -->
    <main
      id="main-content"
      tabindex="-1"
      class="transition-[padding] duration-300 ease-out focus:outline-none"
      :class="{ 'desk:pr-[var(--tutor-w)]': tutorOpen }"
    >
      <slot />
    </main>
  </div>
</template>
