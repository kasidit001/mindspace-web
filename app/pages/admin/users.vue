<script setup lang="ts">
import { KeyRound, Trash2, UserPlus } from '@lucide/vue'
import type { AdminCourse, AdminRole, AdminUser, Permission } from '~/types/admin'

definePageMeta({ layout: 'admin', middleware: 'admin', permission: 'users.manage' })

const api = useAdminApi()
const { user: me, isAdmin, can } = useAuth()

const users = ref<AdminUser[]>([])
const roles = ref<AdminRole[]>([])
const courses = ref<AdminCourse[]>([])
const { loading, loadError, reload, fail, toast, t } = useAdminPage(async () => {
  const [u, r, c] = await Promise.all([api.users(), api.roles(), api.courses()])
  users.value = u
  roles.value = r.roles
  courses.value = c
})

/** A role can be handed out only by someone who holds all of its power (SYSTEM_ADMIN: any). */
function grantable(role: AdminRole): boolean {
  if (isAdmin.value) return true
  return role.name !== 'SYSTEM_ADMIN' && role.permissions.every((p) => can(p as Permission))
}
const roleOptions = computed(() => roles.value.filter(grantable))
const isAllCourses = (role: string) => role === 'SYSTEM_ADMIN'

function replaceUser(next: AdminUser) {
  users.value = users.value.map((u) => (u.id === next.id ? next : u))
}

/* ---------- create ---------- */
const showCreate = ref(false)
const form = reactive({ name: '', email: '', password: '', role: 'USER' })
const creating = ref(false)
const submitted = ref(false)
const formError = computed(() => {
  if (!form.name.trim()) return 'admin.errName'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return 'admin.errEmail'
  if (form.password.length < 6) return 'admin.errPassword'
  return null
})

async function createUser() {
  submitted.value = true
  if (formError.value || creating.value) return
  creating.value = true
  try {
    const created = await api.createUser({ ...form, name: form.name.trim(), email: form.email.trim() })
    users.value = [...users.value, created]
    toast.success(t('admin.createdToast', { name: created.name }))
    Object.assign(form, { name: '', email: '', password: '', role: 'USER' })
    submitted.value = false
    showCreate.value = false
  } catch (err) {
    fail(err)
  } finally {
    creating.value = false
  }
}

/* ---------- role ---------- */
const busyUser = ref<number | null>(null)

async function changeRole(target: AdminUser, event: Event) {
  const select = event.target as HTMLSelectElement
  if (select.value === target.role) return
  busyUser.value = target.id
  try {
    replaceUser(await api.updateUser(target.id, { role: select.value }))
    toast.success(t('admin.roleToast', { name: target.name }))
  } catch (err) {
    select.value = target.role
    fail(err)
  } finally {
    busyUser.value = null
  }
}

/* ---------- delete ---------- */
const pendingDelete = ref<AdminUser | null>(null)
const deleting = ref(false)
const deleteError = ref<string | null>(null)

function askDelete(target: AdminUser) {
  deleteError.value = null
  pendingDelete.value = target
}

/** Deletes after the admin re-enters their own password; a wrong one keeps the dialog open. */
async function confirmDeleteUser(password: string) {
  const target = pendingDelete.value
  if (!target) return
  deleting.value = true
  deleteError.value = null
  try {
    await api.deleteUser(target.id, password)
    users.value = users.value.filter((u) => u.id !== target.id)
    if (editingId.value === target.id) editingId.value = null
    pendingDelete.value = null
    toast.success(t('admin.userDeleted', { name: target.name }))
  } catch (err) {
    deleteError.value = adminErrorMessage(err, t('admin.errorGeneric'))
  } finally {
    deleting.value = false
  }
}

/* ---------- course access ---------- */
const editingId = ref<number | null>(null)
const selected = ref<Set<number>>(new Set())
const savingAccess = ref(false)
const editing = computed(() => users.value.find((u) => u.id === editingId.value) ?? null)

function openAccess(target: AdminUser) {
  editingId.value = target.id
  selected.value = new Set(target.courseIds)
}

function toggleCourse(id: number) {
  const next = new Set(selected.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  selected.value = next
}

async function saveAccess() {
  if (!editing.value || savingAccess.value) return
  savingAccess.value = true
  try {
    replaceUser(await api.setUserCourses(editing.value.id, [...selected.value]))
    toast.success(t('admin.accessToast', { name: editing.value.name }))
    editingId.value = null
    courses.value = await api.courses()
  } catch (err) {
    fail(err)
  } finally {
    savingAccess.value = false
  }
}
</script>

<template>
  <div>
    <AdminPageHeader :title="t('admin.users.title')" :subtitle="t('admin.users.subtitle')">
      <UiButton variant="primary" @click="showCreate = !showCreate">
        <UserPlus :size="15" :stroke-width="2" aria-hidden="true" />
        {{ t('admin.newUser') }}
      </UiButton>
    </AdminPageHeader>

    <p v-if="loadError" class="card mb-6 px-5 py-4 text-sm text-problem-ink" role="alert">
      {{ t('admin.loadError') }}
      <UiButton size="sm" class="ml-2" @click="reload()">{{ t('admin.retry') }}</UiButton>
    </p>

    <form v-if="showCreate" class="card mb-6 grid gap-4 p-5 sm:grid-cols-2" novalidate @submit.prevent="createUser">
      <h2 class="text-base font-bold sm:col-span-2">{{ t('admin.newUser') }}</h2>
      <UiField v-slot="{ id, describedBy, invalid }" :label="t('auth.fullName')" :error="submitted && formError === 'admin.errName' ? t(formError) : undefined">
        <input :id="id" v-model="form.name" class="field" autocomplete="off" :aria-invalid="invalid || undefined" :aria-describedby="describedBy">
      </UiField>
      <UiField v-slot="{ id, describedBy, invalid }" :label="t('auth.email')" :error="submitted && formError === 'admin.errEmail' ? t(formError) : undefined">
        <input :id="id" v-model="form.email" type="email" class="field" autocomplete="off" autocapitalize="none" spellcheck="false" :aria-invalid="invalid || undefined" :aria-describedby="describedBy">
      </UiField>
      <UiField v-slot="{ id, describedBy, invalid }" :label="t('auth.password')" :hint="t('auth.passwordHint')" :error="submitted && formError === 'admin.errPassword' ? t(formError) : undefined">
        <input :id="id" v-model="form.password" type="text" class="field" autocomplete="off" :aria-invalid="invalid || undefined" :aria-describedby="describedBy">
      </UiField>
      <UiField v-slot="{ id }" :label="t('admin.colRole')">
        <select :id="id" v-model="form.role" class="field">
          <option v-for="r in roleOptions" :key="r.id" :value="r.name">{{ r.name }}</option>
        </select>
      </UiField>
      <div class="flex gap-3 sm:col-span-2">
        <UiButton type="submit" variant="primary" :loading="creating">{{ t('admin.create') }}</UiButton>
        <UiButton @click="showCreate = false">{{ t('admin.cancel') }}</UiButton>
      </div>
    </form>

    <div class="card overflow-x-auto">
      <table class="w-full min-w-[640px] text-left text-sm">
        <thead class="border-b border-line text-xs uppercase tracking-wide text-muted">
          <tr>
            <th class="px-5 py-3 font-medium">{{ t('admin.colName') }}</th>
            <th class="px-5 py-3 font-medium">{{ t('admin.colRole') }}</th>
            <th class="px-5 py-3 font-medium">{{ t('admin.colSignIn') }}</th>
            <th class="px-5 py-3 font-medium">{{ t('admin.colCourses') }}</th>
            <th class="w-14 px-5 py-3"><span class="sr-only">{{ t('admin.delete') }}</span></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-divider">
          <tr v-if="loading"><td colspan="5" class="px-5 py-6 text-muted">{{ t('admin.loading') }}</td></tr>
          <tr v-for="u in users" :key="u.id" class="transition-colors hover:bg-line-soft">
            <td class="px-5 py-3">
              <p class="truncate font-medium text-ink">{{ u.name }}<span v-if="u.id === me?.id" class="ml-1.5 text-label text-muted">({{ t('admin.you') }})</span></p>
              <p class="truncate text-label text-muted">{{ u.email }}</p>
            </td>
            <td class="px-5 py-3">
              <select
                class="field !w-auto !py-1"
                :value="u.role"
                :disabled="u.id === me?.id || busyUser === u.id || (!isAdmin && !roleOptions.some((r) => r.name === u.role))"
                :aria-label="`${t('admin.colRole')}: ${u.name}`"
                @change="changeRole(u, $event)"
              >
                <option v-for="r in roles.filter((x) => grantable(x) || x.name === u.role)" :key="r.id" :value="r.name">{{ r.name }}</option>
              </select>
            </td>
            <td class="px-5 py-3">
              <div class="flex flex-wrap gap-1.5">
                <UiTag v-if="u.hasPassword"><KeyRound :size="11" :stroke-width="2" aria-hidden="true" />{{ t('admin.password') }}</UiTag>
                <UiTag v-if="u.hasGoogle">Google</UiTag>
              </div>
            </td>
            <td class="px-5 py-3">
              <span v-if="isAllCourses(u.role)" class="text-label text-muted">{{ t('admin.allCourses') }}</span>
              <UiButton v-else size="sm" @click="openAccess(u)">
                {{ u.courseIds.length ? t('admin.assignedCount', { n: u.courseIds.length }) : t('admin.noAssignments') }}
              </UiButton>
            </td>
            <td class="px-5 py-3 text-right">
              <UiButton
                v-if="u.id !== me?.id && (isAdmin || roleOptions.some((r) => r.name === u.role))"
                size="sm" variant="danger" icon
                :aria-label="`${t('admin.delete')}: ${u.name}`" :title="t('admin.delete')"
                :disabled="busyUser === u.id"
                @click="askDelete(u)"
              ><Trash2 :size="14" :stroke-width="2" aria-hidden="true" /></UiButton>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <AdminPasswordConfirm
      :model-value="!!pendingDelete"
      :title="t('admin.deleteUserTitle', { name: pendingDelete?.name ?? '' })"
      :message="t('admin.confirmDeleteUser', { name: pendingDelete?.name ?? '', email: pendingDelete?.email ?? '' })"
      :confirm-label="t('admin.deleteUserConfirm')"
      :busy="deleting"
      :error="deleteError"
      @update:model-value="(open: boolean) => { if (!open) pendingDelete = null }"
      @confirm="confirmDeleteUser"
    />

    <section v-if="editing" class="card mt-6 p-5" aria-labelledby="admin-access">
      <h2 id="admin-access" class="text-base font-bold">{{ t('admin.accessFor', { name: editing.name }) }}</h2>
      <p class="mt-1 text-sm text-muted">{{ t('admin.accessExplain') }}</p>
      <ul class="mt-4 grid gap-2 sm:grid-cols-2">
        <li v-for="c in courses" :key="c.id">
          <label class="flex cursor-pointer items-start gap-2.5 rounded-lg border border-line px-3 py-2 hover:bg-line-soft">
            <input type="checkbox" class="mt-1" :checked="selected.has(c.id)" @change="toggleCourse(c.id)">
            <span class="min-w-0">
              <span class="block truncate font-medium">{{ c.title }}</span>
              <span class="text-label text-muted">
                {{ c.assignedUserCount ? t('admin.restrictedTo', { n: c.assignedUserCount }) : t('admin.openToAll') }}<template v-if="!c.published"> · {{ t('admin.draft') }}</template>
              </span>
            </span>
          </label>
        </li>
      </ul>
      <div class="mt-5 flex gap-3">
        <UiButton variant="primary" :loading="savingAccess" @click="saveAccess">{{ t('admin.saveAccess') }}</UiButton>
        <UiButton @click="editingId = null">{{ t('admin.cancel') }}</UiButton>
      </div>
    </section>
  </div>
</template>
