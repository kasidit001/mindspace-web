<script setup lang="ts">
import { KeyRound, X } from '@lucide/vue'

/**
 * Sets or changes the signed-in user's own password. A Google-only account has none yet, so it
 * only enters the new one; an account that has one must also give the current one. Native
 * <dialog> like the admin confirm modal: focus trap, Escape and focus restore come from the browser.
 */
const props = defineProps<{ modelValue: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()

const { t } = useLanguage()
const { user, setPassword } = useAuth()
const toast = useToast()

const dialog = ref<HTMLDialogElement | null>(null)
const current = ref('')
const next = ref('')
const busy = ref(false)
const submitted = ref(false)
const error = ref<string | null>(null)
const titleId = useId()
const currentId = useId()
const nextId = useId()

const hasPassword = computed(() => user.value?.hasPassword !== false)
const tooShort = computed(() => submitted.value && next.value.length < 6)

function sync() {
  const el = dialog.value
  if (!el) return
  if (props.modelValue && !el.open) el.showModal()
  else if (!props.modelValue && el.open) el.close()
}
onMounted(sync)
watch(() => props.modelValue, (open) => {
  current.value = ''
  next.value = ''
  submitted.value = false
  error.value = null
  sync()
  if (open) nextTick(() => document.getElementById(hasPassword.value ? currentId : nextId)?.focus())
})

async function submit() {
  submitted.value = true
  error.value = null
  if (next.value.length < 6 || (hasPassword.value && !current.value) || busy.value) return
  busy.value = true
  try {
    await setPassword({ currentPassword: hasPassword.value ? current.value : undefined, newPassword: next.value })
    toast.success(t('toast.passwordSet'))
    emit('update:modelValue', false)
  } catch (err) {
    const e = err as { status?: number; response?: { status?: number } }
    error.value = (e.status ?? e.response?.status) === 403 ? t('auth.wrongCurrentPassword') : t('admin.errorGeneric')
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <dialog
    ref="dialog"
    class="confirm-modal"
    :aria-labelledby="titleId"
    @close="emit('update:modelValue', false)"
    @click.self="!busy && emit('update:modelValue', false)"
  >
    <form class="p-5" novalidate @submit.prevent="submit">
      <header class="flex items-start justify-between gap-3">
        <h2 :id="titleId" class="flex items-center gap-2 text-base font-extrabold">
          <KeyRound :size="18" :stroke-width="2.25" class="shrink-0" aria-hidden="true" />{{ hasPassword ? t('auth.changePassword') : t('auth.setPassword') }}
        </h2>
        <UiButton variant="quiet" size="sm" icon type="button" :aria-label="t('common.close')" :disabled="busy" @click="emit('update:modelValue', false)">
          <X :size="16" :stroke-width="2" aria-hidden="true" />
        </UiButton>
      </header>
      <p class="mt-3 text-sm leading-relaxed text-ink-2">{{ hasPassword ? t('auth.changePasswordBody') : t('auth.setPasswordBody') }}</p>

      <div v-if="hasPassword" class="mt-5">
        <label :for="currentId" class="mb-1.5 block text-label font-bold">{{ t('auth.currentPassword') }}</label>
        <PasswordInput :id="currentId" v-model="current" autocomplete="current-password" :invalid="!!error" />
      </div>
      <div class="mt-4">
        <label :for="nextId" class="mb-1.5 block text-label font-bold">{{ t('auth.newPassword') }}</label>
        <PasswordInput :id="nextId" v-model="next" autocomplete="new-password" :invalid="tooShort" :described-by="`${nextId}-hint`" />
        <p :id="`${nextId}-hint`" class="mt-2 text-label" :class="tooShort ? 'font-semibold text-problem-ink' : 'text-muted'">{{ t('auth.passwordHint') }}</p>
      </div>
      <p v-if="error" role="alert" class="mt-3 text-label font-semibold text-problem-ink">{{ error }}</p>

      <footer class="mt-6 flex justify-end gap-2">
        <UiButton type="button" :disabled="busy" @click="emit('update:modelValue', false)">{{ t('admin.cancel') }}</UiButton>
        <UiButton type="submit" variant="primary" :loading="busy">{{ t('auth.savePassword') }}</UiButton>
      </footer>
    </form>
  </dialog>
</template>

<style scoped>
.confirm-modal {
  width: min(28rem, calc(100vw - 2rem)); margin: auto; padding: 0; border: 1px solid rgb(var(--line-strong));
  border-radius: 12px; background: rgb(var(--card)); color: rgb(var(--ink));
  box-shadow: 0 24px 60px -24px rgb(0 0 0 / .55);
}
.confirm-modal::backdrop { background: rgb(0 0 0 / .55); }
</style>
