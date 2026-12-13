<script setup lang="ts">
import { TriangleAlert } from '@lucide/vue'

definePageMeta({ layout: 'auth' })

const { t } = useLanguage()
const config = useRuntimeConfig()
const toast = useToast()
const route = useRoute()

const token = computed(() => (typeof route.query.token === 'string' ? route.query.token : ''))
const password = ref('')
const submitting = ref(false)
const submitted = ref(false)
const invalidLink = ref(!token.value)
const failed = ref(false)

const passwordError = computed(() => (submitted.value ? validatePassword(password.value) : null))

async function submit() {
  submitted.value = true
  failed.value = false
  if (validatePassword(password.value)) return
  submitting.value = true
  try {
    await $fetch('/api/auth/reset-password', { baseURL: config.public.apiBase, method: 'POST', body: { token: token.value, newPassword: password.value } })
    password.value = ''
    toast.success(t('auth.resetDone'))
    await navigateTo('/login')
  } catch (err) {
    const status = (err as { status?: number; response?: { status?: number } }).status ?? (err as { response?: { status?: number } }).response?.status
    if (status === 400) invalidLink.value = true
    else failed.value = true
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div>
    <div class="auth-card">
      <header>
        <h1 class="h-page">{{ t('auth.resetTitle') }}</h1>
        <p class="t-lede mt-2">{{ t('auth.resetSubtitle') }}</p>
      </header>

      <div v-if="invalidLink" role="alert" class="tag-problem mt-7 flex items-start gap-2.5 rounded-lg border border-problem-ink px-3.5 py-3 text-label">
        <TriangleAlert :size="15" :stroke-width="2.25" class="mt-px shrink-0" aria-hidden="true" />
        <span>{{ t('auth.resetInvalid') }}</span>
      </div>

      <form v-else class="mt-7 space-y-5" novalidate :aria-busy="submitting" @submit.prevent="submit">
        <div v-if="failed" role="alert" class="tag-problem flex items-start gap-2.5 rounded-lg border border-problem-ink px-3.5 py-3 text-label">
          <TriangleAlert :size="15" :stroke-width="2.25" class="mt-px shrink-0" aria-hidden="true" />
          <span>{{ t('auth.error.network') }}</span>
        </div>
        <UiField v-slot="{ id, describedBy, invalid }" :label="t('auth.newPassword')" :hint="t('auth.passwordHint')" :error="passwordError ? t(passwordError) : undefined">
          <PasswordInput :id="id" v-model="password" autocomplete="new-password" :described-by="describedBy" :invalid="invalid" />
        </UiField>
        <UiButton type="submit" variant="primary" size="lg" block :loading="submitting">{{ t('auth.resetSave') }}</UiButton>
      </form>
    </div>

    <p class="mt-6 text-center text-sm text-muted">
      <NuxtLink :to="invalidLink ? '/forgot-password' : '/login'" class="font-semibold text-action-ink hover:underline">
        {{ invalidLink ? t('auth.sendResetLink') : t('auth.backToLogin') }}
      </NuxtLink>
    </p>
  </div>
</template>
