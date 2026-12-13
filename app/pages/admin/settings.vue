<script setup lang="ts">
import type { SystemSettings } from '~/types/admin'

definePageMeta({ layout: 'admin', middleware: 'admin', permission: 'settings.manage' })

const api = useAdminApi()
const { loadSiteConfig } = useSiteConfig()

const saved = ref<SystemSettings | null>(null)
const form = reactive<SystemSettings>({ siteName: '', allowSignup: true, announcement: '' })
const { loading, loadError, reload, fail, toast, t } = useAdminPage(async () => {
  saved.value = await api.settings()
  Object.assign(form, saved.value)
})

const dirty = computed(() => !!saved.value && (form.siteName !== saved.value.siteName || form.allowSignup !== saved.value.allowSignup || form.announcement !== saved.value.announcement))
const saving = ref(false)

async function save() {
  if (!form.siteName.trim() || saving.value) return
  saving.value = true
  try {
    saved.value = await api.updateSettings({ siteName: form.siteName.trim(), allowSignup: form.allowSignup, announcement: form.announcement.trim() })
    Object.assign(form, saved.value)
    toast.success(t('admin.settings.saved'))
    await loadSiteConfig()
  } catch (err) {
    fail(err)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div>
    <AdminPageHeader :title="t('admin.settings.title')" :subtitle="t('admin.settings.subtitle')" />

    <p v-if="loadError" class="card mb-6 px-5 py-4 text-sm text-problem-ink" role="alert">
      {{ t('admin.loadError') }}
      <UiButton size="sm" class="ml-2" @click="reload()">{{ t('admin.retry') }}</UiButton>
    </p>
    <p v-else-if="loading" class="text-sm text-muted">{{ t('admin.loading') }}</p>

    <form v-else class="card grid max-w-2xl gap-5 p-5" novalidate @submit.prevent="save">
      <UiField v-slot="{ id }" :label="t('admin.settings.siteName')">
        <input :id="id" v-model="form.siteName" class="field" maxlength="60" autocomplete="off">
      </UiField>

      <div>
        <label class="flex cursor-pointer items-start gap-2.5">
          <input v-model="form.allowSignup" type="checkbox" class="mt-1">
          <span>
            <span class="block font-medium">{{ t('admin.settings.allowSignup') }}</span>
            <span class="text-label text-muted">{{ t('admin.settings.allowSignupHelp') }}</span>
          </span>
        </label>
      </div>

      <UiField v-slot="{ id, describedBy }" :label="t('admin.settings.announcement')" :hint="t('admin.settings.announcementHelp')">
        <textarea :id="id" v-model="form.announcement" class="field min-h-20" maxlength="280" :aria-describedby="describedBy" />
      </UiField>

      <div>
        <UiButton type="submit" variant="primary" :loading="saving" :disabled="!dirty || !form.siteName.trim()">{{ t('admin.save') }}</UiButton>
      </div>
    </form>
  </div>
</template>
