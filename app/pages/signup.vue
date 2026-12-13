<script setup lang="ts">
import { TriangleAlert } from '@lucide/vue'

// Standalone page — no app frame around the sign-in form.
definePageMeta({ layout: false })

const { t } = useLanguage()
const { signup } = useAuth()
const toast = useToast()

const name = ref('')
const email = ref('')
const password = ref('')
const confirmPassword = ref('')
const submitting = ref(false)
const submitted = ref(false)
const touched = reactive({ name: false, email: false, password: false, confirm: false })
const errorKey = ref<string | null>(null)
// The free-tier API sleeps when idle, so the first request can take ~a minute.
const slow = ref(false)

const show = (key: keyof typeof touched, problem: string | null) => (touched[key] || submitted.value ? problem : null)
const nameError = computed(() => show('name', validateName(name.value)))
const emailError = computed(() => show('email', validateEmail(email.value)))
const passwordError = computed(() => show('password', validatePassword(password.value)))
const confirmError = computed(() => show('confirm', validateConfirm(password.value, confirmPassword.value)))

async function submit() {
  submitted.value = true
  errorKey.value = null
  if (validateName(name.value) || validateEmail(email.value) || validatePassword(password.value) || validateConfirm(password.value, confirmPassword.value)) {
    await nextTick()
    document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
    return
  }
  submitting.value = true
  const slowTimer = setTimeout(() => { slow.value = true }, 5000)
  try {
    await signup({ name: name.value.trim(), email: email.value.trim(), password: password.value })
    password.value = ''
    confirmPassword.value = ''
    toast.success(t('toast.signupSuccess'))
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
  <main class="min-h-app flex items-center justify-center bg-paper px-5 py-14 text-ink">
    <div class="reveal w-full max-w-[26rem]">
      <NuxtLink to="/" class="mb-8 flex items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-action-ink">
        <AppLogo />
      </NuxtLink>

      <div class="sheet p-6 sm:p-8">
        <header>
          <h1 class="text-title font-extrabold">{{ t('auth.signupTitle') }}</h1>
          <p class="mt-1.5 text-sm text-muted">{{ t('auth.signupSubtitle') }}</p>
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

          <UiField v-slot="{ id, describedBy, invalid }" :label="t('auth.fullName')" :error="nameError ? t(nameError) : undefined">
            <input
              :id="id"
              v-model="name"
              type="text"
              autocomplete="name"
              class="field"
              :aria-invalid="invalid || undefined"
              :aria-describedby="describedBy"
              :disabled="submitting"
              @blur="touched.name = true"
            >
          </UiField>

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

          <UiField
            v-slot="{ id, describedBy, invalid }"
            :label="t('auth.password')"
            :hint="t('auth.passwordHint')"
            :error="passwordError ? t(passwordError) : undefined"
          >
            <PasswordInput
              :id="id"
              v-model="password"
              autocomplete="new-password"
              :described-by="describedBy"
              :invalid="invalid"
              @blur="touched.password = true"
            />
          </UiField>

          <UiField v-slot="{ id, describedBy, invalid }" :label="t('auth.confirmPassword')" :error="confirmError ? t(confirmError) : undefined">
            <PasswordInput
              :id="id"
              v-model="confirmPassword"
              autocomplete="new-password"
              :described-by="describedBy"
              :invalid="invalid"
              @blur="touched.confirm = true"
            />
          </UiField>

          <UiButton type="submit" variant="primary" size="lg" block :loading="submitting">
            {{ submitting ? t('auth.signingUp') : t('auth.signUp') }}
          </UiButton>
          <p v-if="slow" class="text-center text-xs text-muted" role="status">{{ t('auth.slowServer') }}</p>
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
  </main>
</template>
