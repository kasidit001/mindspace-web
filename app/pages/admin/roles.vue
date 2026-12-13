<script setup lang="ts">
import { Lock, Plus, Trash2 } from '@lucide/vue'
import type { AdminRole, Permission } from '~/types/admin'

definePageMeta({ layout: 'admin', middleware: 'admin', permission: 'roles.manage' })

const api = useAdminApi()
const { isAdmin, can } = useAuth()

const roles = ref<AdminRole[]>([])
const drafts = reactive<Record<number, { description: string; permissions: string[] }>>({})
const { loading, loadError, reload, fail, confirmDelete, toast, t } = useAdminPage(async () => {
  roles.value = (await api.roles()).roles
  roles.value.forEach(resetDraft)
})

/** The editable copy of a role; the card compares it with the saved role to show Save. */
function resetDraft(role: AdminRole) {
  drafts[role.id] = { description: role.description ?? '', permissions: [...role.permissions] }
}

// You cannot hand out a permission you do not hold; the API refuses it too.
const lockedOff = (p: Permission) => !isAdmin.value && !can(p)
/** Whether this role is above the signed-in admin's own power (so it cannot be edited). */
const outranks = (role: AdminRole) => !isAdmin.value && role.permissions.some((p) => !can(p as Permission))

/* ---------- create ---------- */
const showCreate = ref(false)
const form = reactive({ name: '', description: '', permissions: [] as string[] })
const creating = ref(false)
const nameOk = computed(() => /^[A-Za-z][A-Za-z0-9_]{1,39}$/.test(form.name.trim()))

async function createRole() {
  if (!nameOk.value || creating.value) return
  creating.value = true
  try {
    const created = await api.createRole({ name: form.name.trim(), description: form.description.trim() || undefined, permissions: form.permissions })
    roles.value = [...roles.value, created]
    resetDraft(created)
    toast.success(t('admin.roles.created', { name: created.name }))
    Object.assign(form, { name: '', description: '', permissions: [] })
    showCreate.value = false
  } catch (err) {
    fail(err)
  } finally {
    creating.value = false
  }
}

/* ---------- edit ---------- */
const saving = ref<number | null>(null)

const draftOf = (role: AdminRole) => drafts[role.id] ?? { description: '', permissions: [] }
const dirty = (role: AdminRole) => {
  const d = drafts[role.id]
  return !!d && (d.description !== (role.description ?? '') || d.permissions.join() !== role.permissions.join())
}

async function save(role: AdminRole) {
  const d = draftOf(role)
  saving.value = role.id
  try {
    const next = await api.updateRole(role.id, { description: d.description.trim() || null, permissions: d.permissions })
    roles.value = roles.value.map((r) => (r.id === next.id ? next : r))
    resetDraft(next)
    toast.success(t('admin.roles.saved', { name: next.name }))
  } catch (err) {
    fail(err)
  } finally {
    saving.value = null
  }
}

async function remove(role: AdminRole) {
  if (!confirmDelete(t('admin.roles.confirmDelete', { name: role.name }))) return
  try {
    await api.deleteRole(role.id)
    roles.value = roles.value.filter((r) => r.id !== role.id)
    toast.success(t('admin.roles.deleted', { name: role.name }))
  } catch (err) {
    fail(err)
  }
}
</script>

<template>
  <div>
    <AdminPageHeader :title="t('admin.roles.title')" :subtitle="t('admin.roles.subtitle')">
      <UiButton variant="primary" @click="showCreate = !showCreate">
        <Plus :size="15" :stroke-width="2" aria-hidden="true" />
        {{ t('admin.roles.new') }}
      </UiButton>
    </AdminPageHeader>

    <p v-if="loadError" class="card mb-6 px-5 py-4 text-sm text-problem-ink" role="alert">
      {{ t('admin.loadError') }}
      <UiButton size="sm" class="ml-2" @click="reload()">{{ t('admin.retry') }}</UiButton>
    </p>

    <form v-if="showCreate" class="card mb-6 grid gap-4 p-5" novalidate @submit.prevent="createRole">
      <h2 class="text-base font-bold">{{ t('admin.roles.new') }}</h2>
      <div class="grid gap-4 sm:grid-cols-2">
        <UiField v-slot="{ id, describedBy }" :label="t('admin.roles.name')" :hint="t('admin.roles.nameHint')">
          <input :id="id" v-model="form.name" class="field font-mono uppercase" autocomplete="off" spellcheck="false" :aria-describedby="describedBy">
        </UiField>
        <UiField v-slot="{ id }" :label="t('admin.roles.description')">
          <input :id="id" v-model="form.description" class="field" autocomplete="off" maxlength="255">
        </UiField>
      </div>
      <fieldset>
        <legend class="mb-2 text-label font-medium text-muted">{{ t('admin.roles.permissions') }}</legend>
        <AdminPermissionPicker v-model="form.permissions" :locked-off="lockedOff" />
      </fieldset>
      <div class="flex gap-3">
        <UiButton type="submit" variant="primary" :loading="creating" :disabled="!nameOk">{{ t('admin.create') }}</UiButton>
        <UiButton @click="showCreate = false">{{ t('admin.cancel') }}</UiButton>
      </div>
    </form>

    <p v-if="loading" class="text-sm text-muted">{{ t('admin.loading') }}</p>

    <ul class="grid gap-4">
      <li v-for="role in roles" :key="role.id" class="card p-5">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <h2 class="flex items-center gap-2 font-mono text-base font-bold">
              {{ role.name }}
              <UiTag v-if="role.isSystem"><Lock :size="11" :stroke-width="2" aria-hidden="true" />{{ t('admin.roles.system') }}</UiTag>
            </h2>
            <p class="mt-0.5 text-label text-muted">{{ t('admin.roles.userCount', { n: role.userCount }) }}</p>
          </div>
          <div v-if="!role.isSystem" class="flex gap-2">
            <UiButton v-if="dirty(role)" variant="primary" size="sm" :loading="saving === role.id" @click="save(role)">{{ t('admin.save') }}</UiButton>
            <UiButton size="sm" variant="danger" :disabled="role.userCount > 0 || outranks(role)" :title="role.userCount > 0 ? t('admin.roles.inUse') : undefined" @click="remove(role)">
              <Trash2 :size="14" :stroke-width="2" aria-hidden="true" />
              {{ t('admin.delete') }}
            </UiButton>
          </div>
        </div>

        <template v-if="role.isSystem">
          <p class="mt-3 text-sm text-muted">{{ role.description }}</p>
          <p class="mt-3 text-label text-muted">{{ role.name === 'SYSTEM_ADMIN' ? t('admin.roles.allPermissions') : t('admin.roles.noPermissions') }}</p>
        </template>
        <template v-else>
          <UiField v-slot="{ id }" class="mt-3" :label="t('admin.roles.description')">
            <input :id="id" v-model="draftOf(role).description" class="field" maxlength="255" :disabled="outranks(role)">
          </UiField>
          <div class="mt-3">
            <AdminPermissionPicker v-model="draftOf(role).permissions" :locked-off="lockedOff" :disabled="outranks(role)" />
          </div>
          <p v-if="outranks(role)" class="mt-3 text-label text-muted">{{ t('admin.roles.outranks') }}</p>
        </template>
      </li>
    </ul>
  </div>
</template>
