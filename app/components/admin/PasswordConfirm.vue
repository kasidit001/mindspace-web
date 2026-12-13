<script setup lang="ts">
import { TriangleAlert, X } from '@lucide/vue'

/**
 * Asks the acting admin to re-enter their password before something destructive. Built on the
 * native <dialog> like UiDrawer, so the browser traps focus, closes on Escape and restores focus.
 * The parent does the call and reports a wrong password through `error`; the dialog stays open.
 */
const props = defineProps<{
  modelValue: boolean
  title: string
  message: string
  confirmLabel: string
  busy?: boolean
  error?: string | null
}>()
const emit = defineEmits<{ 'update:modelValue': [value: boolean]; confirm: [password: string] }>()

const { t } = useLanguage()
const dialog = ref<HTMLDialogElement | null>(null)
const password = ref('')
const titleId = useId()
const input = useId()

function sync() {
  const el = dialog.value
  if (!el) return
  if (props.modelValue && !el.open) el.showModal()
  else if (!props.modelValue && el.open) el.close()
}
onMounted(sync)
watch(() => props.modelValue, (open) => {
  password.value = ''
  sync()
  if (open) nextTick(() => document.getElementById(input)?.focus())
})
// A rejected password keeps the dialog open, so put the cursor back for the retry.
watch(() => props.error, (e) => { if (e) { password.value = ''; nextTick(() => document.getElementById(input)?.focus()) } })

function submit() {
  if (!password.value || props.busy) return
  emit('confirm', password.value)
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
          <TriangleAlert :size="18" :stroke-width="2.25" class="shrink-0 text-problem-ink" aria-hidden="true" />{{ title }}
        </h2>
        <UiButton variant="quiet" size="sm" icon type="button" :aria-label="t('common.close')" :disabled="busy" @click="emit('update:modelValue', false)">
          <X :size="16" :stroke-width="2" aria-hidden="true" />
        </UiButton>
      </header>
      <p class="mt-3 text-sm leading-relaxed text-ink-2">{{ message }}</p>

      <div class="mt-5">
        <label :for="input" class="mb-1.5 block text-label font-bold">{{ t('admin.confirmPasswordLabel') }}</label>
        <PasswordInput :id="input" v-model="password" autocomplete="current-password" :invalid="!!error" :described-by="error ? `${input}-err` : undefined" />
        <p v-if="error" :id="`${input}-err`" role="alert" class="mt-2 text-label font-semibold text-problem-ink">{{ error }}</p>
      </div>

      <footer class="mt-6 flex justify-end gap-2">
        <UiButton type="button" :disabled="busy" @click="emit('update:modelValue', false)">{{ t('admin.cancel') }}</UiButton>
        <UiButton type="submit" variant="danger" :loading="busy" :disabled="!password">{{ confirmLabel }}</UiButton>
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
