<script setup lang="ts">
// Standalone page — no app frame around the sign-in form.
definePageMeta({ layout: false })

const { t } = useLanguage()
const { signup } = useAuth()

const name = ref('')
const email = ref('')
const password = ref('')
const confirmPassword = ref('')
const submitting = ref(false)
const errorKey = ref<string | null>(null)
// The free-tier API sleeps when idle, so the first request can take ~a minute.
const slow = ref(false)

const mismatch = computed(() =>
  confirmPassword.value.length > 0 && password.value !== confirmPassword.value
)

async function submit() {
  if (!name.value.trim() || !email.value.trim() || !password.value || mismatch.value) return
  submitting.value = true
  errorKey.value = null
  const slowTimer = setTimeout(() => { slow.value = true }, 5000)
  try {
    await signup({ name: name.value.trim(), email: email.value.trim(), password: password.value })
    password.value = ''
    confirmPassword.value = ''
    await navigateTo('/dashboard')
  } catch (err) {
    errorKey.value = authErrorKey(err)
  } finally {
    clearTimeout(slowTimer)
    slow.value = false
    submitting.value = false
  }
}
</script>

<template>
  <div class="min-h-app flex items-center justify-center bg-paper px-6 py-16 text-ink">
    <div class="reveal w-full max-w-md">
      <NuxtLink to="/" class="mb-8 flex items-center justify-center">
        <AppLogo />
      </NuxtLink>

      <div class="sheet p-6 sm:p-8">
        <h1 class="text-title font-extrabold">{{ t('auth.signupTitle') }}</h1>
        <p class="mt-1.5 text-sm text-muted">{{ t('auth.signupSubtitle') }}</p>

        <form class="mt-6 space-y-4" @submit.prevent="submit">
          <label class="block">
            <span class="mb-1.5 block text-label font-bold text-ink-2">{{ t('auth.fullName') }}</span>
            <input
              v-model="name"
              type="text"
              autocomplete="name"
              required
              class="field"
            >
          </label>
          <label class="block">
            <span class="mb-1.5 block text-label font-bold text-ink-2">{{ t('auth.email') }}</span>
            <input
              v-model="email"
              type="email"
              autocomplete="email"
              required
              class="field"
            >
          </label>
          <label class="block">
            <span class="mb-1.5 block text-label font-bold text-ink-2">{{ t('auth.password') }}</span>
            <PasswordInput v-model="password" autocomplete="new-password" />
          </label>
          <label class="block">
            <span class="mb-1.5 block text-label font-bold text-ink-2">{{ t('auth.confirmPassword') }}</span>
            <PasswordInput v-model="confirmPassword" autocomplete="new-password" :error="mismatch" />
            <span v-if="mismatch" class="mt-1 block text-xs text-problem-ink">
              {{ t('auth.passwordMismatch') }}
            </span>
          </label>

          <p
            v-if="errorKey"
            role="alert"
            class="tag-problem rounded-lg border border-problem-ink px-3 py-2 text-label"
          >
            {{ t(errorKey) }}
          </p>

          <button
            type="submit"
            class="btn btn-primary btn-md w-full"
            :disabled="submitting || mismatch"
          >
            {{ t('auth.signUp') }}
          </button>
          <p v-if="slow" class="text-center text-xs text-muted">{{ t('auth.slowServer') }}</p>
        </form>

        <SocialLoginButtons mode="signup" />
      </div>

      <p class="mt-6 text-center text-sm text-muted">
        {{ t('auth.haveAccount') }}
        <NuxtLink to="/login" class="font-semibold text-action-ink hover:underline">
          {{ t('auth.logIn') }}
        </NuxtLink>
      </p>
    </div>
  </div>
</template>
