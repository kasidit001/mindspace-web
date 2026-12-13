<script setup lang="ts">
import { BookOpen, Database, LayoutDashboard, Settings, Users } from '@lucide/vue'

// Internal reference for the interface kit. Not linked from the app and kept out of search.
useHead({ title: 'Design system', meta: [{ name: 'robots', content: 'noindex' }] })

const toast = useToast()
const tones = ['neutral', 'action', 'done', 'tutor', 'note', 'problem', 'orange', 'blue'] as const
const nav = [
  { key: 'a', to: '/design', label: 'Overview', icon: LayoutDashboard, active: true },
  { key: 'b', to: '/design#b', label: 'Courses', icon: BookOpen },
  { key: 'c', to: '/design#c', label: 'Users', icon: Users },
  { key: 'd', to: '/design#d', label: 'Settings', icon: Settings }
]
const swatches = ['paper', 'paper-2', 'card', 'raised', 'line', 'line-strong', 'action', 'done', 'tutor', 'note', 'problem', 'blue']
</script>

<template>
  <div class="page space-y-14">
    <header>
      <p class="t-overline">Mindspace UI kit</p>
      <h1 class="h-page mt-2">Design system</h1>
      <p class="t-lede mt-3">Flat surfaces, one radius, and color only where it carries meaning: coral for the next action, green for progress and success, red for errors. Everything below is the live component, not a screenshot.</p>
    </header>

    <section class="space-y-4">
      <h2 class="h-section">Type</h2>
      <div class="rounded-xl border border-line bg-card p-6 space-y-3">
        <p class="h-page">Page title, 28 / 700</p>
        <p class="h-section">Section heading, 17 / 700</p>
        <p class="t-lede">Lede, 14 / 1.65 in muted ink, capped at 62 characters so a line stays readable.</p>
        <p class="text-ui">Body, 13. The interface floor is 12 and nothing is set smaller.</p>
        <p class="t-caption">Caption, 12, for meta rows and helper text.</p>
        <p class="t-overline">Overline, 11, tracked</p>
      </div>
    </section>

    <section class="space-y-4">
      <h2 class="h-section">Color</h2>
      <ul class="grid grid-cols-3 gap-3 sm:grid-cols-4 desk:grid-cols-6">
        <li v-for="s in swatches" :key="s">
          <span class="block h-12 rounded-lg border border-line-strong" :style="{ background: `rgb(var(--${s}))` }" />
          <span class="t-caption mt-1.5 block font-mono">{{ s }}</span>
        </li>
      </ul>
    </section>

    <section class="space-y-4">
      <h2 class="h-section">Buttons and tags</h2>
      <div class="flex flex-wrap items-center gap-3">
        <UiButton variant="primary">Continue</UiButton>
        <UiButton>Secondary</UiButton>
        <UiButton variant="quiet">Quiet</UiButton>
        <UiButton variant="danger">Delete</UiButton>
        <UiButton variant="primary" loading>Saving</UiButton>
        <UiButton disabled>Disabled</UiButton>
        <UiButton variant="primary" size="sm">Small</UiButton>
        <UiButton variant="primary" size="lg">Large</UiButton>
      </div>
      <div class="flex flex-wrap gap-2">
        <UiTag v-for="tone in tones" :key="tone" :tone="tone">{{ tone }}</UiTag>
      </div>
    </section>

    <section class="space-y-4">
      <h2 class="h-section">Course cards and progress</h2>
      <div class="grid gap-5 sm:grid-cols-2 desk:grid-cols-3">
        <UiCourseCard to="/design" tech="ts" title="TypeScript Mastery" level="Intermediate" level-tone="action" :tags="['TypeScript', 'Types']" lessons="12/24 lessons" duration="6 h" :percent="50" />
        <UiCourseCard to="/design" tech="sql" title="SQL Foundations" level="Beginner" level-tone="done" :tags="['SQL']" lessons="18 lessons" duration="4 h" :percent="0" />
        <UiCourseCard to="/design" tech="go" title="Go Microservices" level="Advanced" level-tone="tutor" lessons="30/30 lessons" duration="9 h" :percent="100" />
      </div>
      <div class="flex flex-wrap items-center gap-8 rounded-xl border border-line bg-card p-6">
        <UiProgressRing :value="72" label="Course progress" />
        <UiProgressRing :value="30" :size="40" label="Small ring" />
        <div class="w-64 space-y-3">
          <UiProgress :value="25" label="25 percent" />
          <UiProgress :value="60" label="60 percent" tone="action" />
          <UiProgress :value="100" label="Complete" />
        </div>
      </div>
    </section>

    <section class="space-y-4">
      <h2 class="h-section">Lab cards</h2>
      <div class="grid gap-3 desk:grid-cols-2">
        <UiLabCard kind="code" title="Reverse a string" meta="TypeScript · 15 pts" status="done" />
        <UiLabCard kind="sql" title="Join orders to customers" meta="SQL · 20 pts" />
        <UiLabCard kind="quiz" title="Check: indexes" meta="Quiz · 5 questions" />
        <UiLabCard kind="predict" title="What does this print?" meta="Predict · 10 pts" />
      </div>
    </section>

    <section class="space-y-4">
      <h2 class="h-section">Navigation and forms</h2>
      <div class="grid gap-6 desk:grid-cols-[232px_minmax(0,1fr)]">
        <UiSideNav :items="nav" title="Sections" label="Example navigation" />
        <div class="auth-card space-y-4">
          <UiField v-slot="{ id, describedBy }" label="Email" hint="We never share it.">
            <input :id="id" class="field" type="email" placeholder="you@example.com" :aria-describedby="describedBy">
          </UiField>
          <UiField v-slot="{ id, describedBy, invalid }" label="Password" error="Use at least 8 characters.">
            <input :id="id" class="field" type="password" aria-invalid="true" :aria-describedby="describedBy" :data-invalid="invalid">
          </UiField>
        </div>
      </div>
    </section>

    <section class="space-y-4">
      <h2 class="h-section">Toasts</h2>
      <div class="flex flex-wrap gap-3">
        <UiButton @click="toast.success('Lesson marked complete.')">Success</UiButton>
        <UiButton @click="toast.info('Your progress syncs when you sign in.')">Info</UiButton>
        <UiButton @click="toast.error('Could not reach the server.')">Error</UiButton>
      </div>
      <p class="t-caption flex items-center gap-2"><Database :size="13" aria-hidden="true" /> Toasts sit bottom right, stack to four, and clear themselves after 4 seconds (6 for errors).</p>
    </section>
  </div>
</template>
