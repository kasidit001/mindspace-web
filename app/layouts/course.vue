<script setup lang="ts">
// The lesson reader's workbench, laid out like the reference: the top bar, a
// 296px course tree on paper (no frame), and the reading sheet. Each pane
// scrolls on its own. Below `lg` the tree lives in the top bar's drawer.
const tutorOpen = useChatDrawerOpen()
const course = useCurrentCourse()
const { t } = useLanguage()
</script>

<template>
  <div class="h-app flex flex-col overflow-hidden">
    <ShellHeader />

    <div class="flex min-h-0 flex-1 transition-[padding] duration-300 ease-out" :class="{ 'desk:pr-[var(--tutor-w)]': tutorOpen }">
      <aside
        class="hidden w-[var(--rail-w)] shrink-0 flex-col pb-3.5 pl-[25px] pr-[13px] pt-[26px] desk:flex"
        :aria-label="t('shell.lessons')"
      >
        <CourseRail :course="course" />
      </aside>

      <main id="main-content" tabindex="-1" class="scrollbar-thin min-w-0 flex-1 overflow-y-auto focus:outline-none">
        <slot />
      </main>
    </div>
  </div>
</template>
