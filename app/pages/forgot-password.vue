<script setup lang="ts">
import { MailCheck, TriangleAlert } from '@lucide/vue'

definePageMeta({ layout: 'auth' })

const { t } = useLanguage()
const config = useRuntimeConfig()
const email = ref('')
const submitting = ref(false)
const submitted = ref(false)
const sent = ref(false)
const failed = ref(false)

const emailError = computed(() => (submitted.value ? validateEmail(email.value) : null))

async function submit() {
  submitted.value = true
  failed.value = false
  if (validateEmail(email.value)) return
  submitting.value = true
  try {
    await $fetch('/api/auth/forgot-password', { baseURL: config.public.apiBase, method: 'POST', body: { email: email.value.trim() } })
    sent.value = true
  } catch {
    failed.value = true
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div>
    <div class="auth-card">
      <header>
        <h1 class="h-page">{{ t('auth.forgotTitle') }}</h1>
        <p class="t-lede mt-2">{{ t('auth.forgotSubtitle') }}</p>
      </header>

      <div v-if="sent" role="status" class="mt-7 flex items-start gap-2.5 rounded-lg border border-line px-3.5 py-3 text-label">
        <MailCheck :size="15" :stroke-width="2.25" class="mt-px shrink-0" aria-hidden="true" />
        <span>{{ t('auth.resetLinkSent') }}</span>
      </div>

      <form v-else class="mt-7 space-y-5" novalidate :aria-busy="submitting" @submit.prevent="submit">
        <div v-if="failed" role="alert" class="tag-problem flex items-start gap-2.5 rounded-lg border border-problem-ink px-3.5 py-3 text-label">
          <TriangleAlert :size="15" :stroke-width="2.25" class="mt-px shrink-0" aria-hidden="true" />
          <span>{{ t('auth.error.network') }}</span>
        </div>
        <UiField v-slot="{ id, describedBy, invalid }" :label="t('auth.email')" :error="emailError ? t(emailError) : undefined">
          <input
            :id="id"
            v-model="email"
            type="email"
            inputmode="email"
            autocomplete="email"
            autocapitalize="none"
            spellcheck="false"
            class="field"
            :aria-invalid="invalid || undefined"
            :aria-describedby="describedBy"
            :disabled="submitting"
          >
        </UiField>
        <UiButton type="submit" variant="primary" size="lg" block :loading="submitting">
          {{ submitting ? t('auth.sendingResetLink') : t('auth.sendResetLink') }}
        </UiButton>
      </form>
    </div>

    <p class="mt-6 text-center text-sm text-muted">
      <NuxtLink to="/login" class="font-semibold text-action-ink hover:underline">{{ t('auth.backToLogin') }}</NuxtLink>
    </p>
  </div>
</template>
