<script setup lang="ts">
import { TriangleAlert } from '@lucide/vue'

definePageMeta({ layout: 'auth' })

const { t } = useLanguage()
const { settings } = useSiteConfig()
const { login } = useAuth()
const toast = useToast()

const email = ref('')
const password = ref('')
const submitting = ref(false)
const submitted = ref(false)
const touched = reactive({ email: false, password: false })
const errorKey = ref<string | null>(null)
// The free-tier API sleeps when idle, so the first request can take ~a minute.
const slow = ref(false)

// A field shows its message after it was left once, or after a submit attempt.
const emailError = computed(() => (touched.email || submitted.value ? validateEmail(email.value) : null))
const passwordError = computed(() => (touched.password || submitted.value ? validatePassword(password.value) : null))

async function submit() {
  submitted.value = true
  errorKey.value = null
  if (validateEmail(email.value) || validatePassword(password.value)) {
    await nextTick()
    document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
    return
  }
  submitting.value = true
  const slowTimer = setTimeout(() => { slow.value = true }, 5000)
  try {
    await login({ email: email.value.trim(), password: password.value })
    password.value = ''
    toast.success(t('toast.loginSuccess'))
    await navigateTo('/dashboard')
  } catch (err) {
    errorKey.value = authErrorKey(err)
    if (errorKey.value.endsWith('network')) toast.error(t('toast.networkError'))
  } finally {
    clearTimeout(slowTimer)
    slow.value = false
    submitting.value = false
  }
}
</script>

<template>
  <div>
      <div class="auth-card">
        <header>
          <h1 class="h-page">{{ t('auth.loginTitle') }}</h1>
          <p class="t-lede mt-2">{{ t('auth.loginSubtitle') }}</p>
        </header>

        <form class="mt-7 space-y-5" novalidate :aria-busy="submitting" @submit.prevent="submit">
          <div
            v-if="errorKey"
            role="alert"
            class="tag-problem flex items-start gap-2.5 rounded-lg border border-problem-ink px-3.5 py-3 text-label"
          >
            <TriangleAlert :size="15" :stroke-width="2.25" class="mt-px shrink-0" aria-hidden="true" />
            <span>{{ t(errorKey) }}</span>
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
              @blur="touched.email = true"
            >
          </UiField>

          <UiField v-slot="{ id, describedBy, invalid }" :label="t('auth.password')" :error="passwordError ? t(passwordError) : undefined">
            <PasswordInput
              :id="id"
              v-model="password"
              autocomplete="current-password"
              :described-by="describedBy"
              :invalid="invalid"
              @blur="touched.password = true"
            />
          </UiField>
          <p class="-mt-2 text-right text-sm">
            <NuxtLink to="/forgot-password" class="font-semibold text-action-ink hover:underline">{{ t('auth.forgotPassword') }}</NuxtLink>
          </p>

          <UiButton type="submit" variant="primary" size="lg" block :loading="submitting">
            {{ submitting ? t('auth.signingIn') : t('auth.logIn') }}
          </UiButton>
          <p v-if="slow" class="text-center text-xs text-muted" role="status">{{ t('auth.slowServer') }}</p>
        </form>

        <SocialLoginButtons mode="login" />
      </div>

      <p v-if="settings.allowSignup" class="mt-6 text-center text-sm text-muted">
        {{ t('auth.noAccount') }}
        <NuxtLink to="/signup" class="font-semibold text-action-ink hover:underline">
          {{ t('auth.signUp') }}
        </NuxtLink>
      </p>
  </div>
</template>
