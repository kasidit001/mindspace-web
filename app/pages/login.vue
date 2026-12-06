<script setup lang="ts">
// Standalone page — no app frame around the sign-in form.
definePageMeta({ layout: false })

const { t } = useLanguage()
const { login } = useAuth()
const toast = useToast()

const email = ref('')
const password = ref('')
const submitting = ref(false)
const errorKey = ref<string | null>(null)
// The free-tier API sleeps when idle, so the first request can take ~a minute.
const slow = ref(false)

async function submit() {
  if (!email.value.trim() || !password.value) return
  submitting.value = true
  errorKey.value = null
  const slowTimer = setTimeout(() => { slow.value = true }, 5000)
  try {
    await login({ email: email.value.trim(), password: password.value })
    password.value = ''
    toast.success(t('toast.loginSuccess'))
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
        <h1 class="text-title font-extrabold">{{ t('auth.loginTitle') }}</h1>
        <p class="mt-1.5 text-sm text-muted">{{ t('auth.loginSubtitle') }}</p>

        <form class="mt-6 space-y-4" @submit.prevent="submit">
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
            <PasswordInput v-model="password" autocomplete="current-password" />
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
            :disabled="submitting"
          >
            {{ t('auth.logIn') }}
          </button>
          <p v-if="slow" class="text-center text-xs text-muted">{{ t('auth.slowServer') }}</p>
        </form>

        <SocialLoginButtons mode="login" />
      </div>

      <p class="mt-6 text-center text-sm text-muted">
        {{ t('auth.noAccount') }}
        <NuxtLink to="/signup" class="font-semibold text-action-ink hover:underline">
          {{ t('auth.signUp') }}
        </NuxtLink>
      </p>
    </div>
  </div>
</template>
