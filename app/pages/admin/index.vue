<script setup lang="ts">
import { KeyRound, Lock, Globe, UserPlus } from '@lucide/vue'
import type { AdminCourse, AdminOverview, AdminUser } from '~/types/admin'

// SYSTEM_ADMIN-only console. The `admin` middleware is a UI convenience; the
// real check is on the API, which rejects every /api/admin call from anyone
// else with 403.
definePageMeta({ middleware: 'admin' })

const { t } = useLanguage()
const { user: me } = useAuth()
const toast = useToast()
const api = useAdminApi()

const overview = ref<AdminOverview | null>(null)
const users = ref<AdminUser[]>([])
const courses = ref<AdminCourse[]>([])
const loading = ref(true)
const loadError = ref(false)

async function load() {
  try {
    const [o, u, c] = await Promise.all([api.overview(), api.users(), api.courses()])
    overview.value = o
    users.value = u
    courses.value = c
    loadError.value = false
  } catch {
    loadError.value = true
  } finally {
    loading.value = false
  }
}

// Wait for app.vue to restore the session from localStorage, then load.
const { token } = useAuth()
watch(token, (value) => { if (value) load() }, { immediate: true })

/** Reload the figures that depend on assignments or publishing after a change. */
async function refreshSummary() {
  try {
    const [o, c] = await Promise.all([api.overview(), api.courses()])
    overview.value = o
    courses.value = c
  } catch {
    // The change itself already succeeded; the next full load corrects the numbers.
  }
}

function fail(err: unknown) {
  toast.error(adminErrorMessage(err, t('admin.errorGeneric')))
}

/* ---------- create user ---------- */
const showCreate = ref(false)
const form = reactive({ name: '', email: '', password: '', role: 'USER' as 'USER' | 'SYSTEM_ADMIN' })
const creating = ref(false)

const formError = computed(() => {
  if (!form.name.trim()) return 'admin.errName'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return 'admin.errEmail'
  if (form.password.length < 6) return 'admin.errPassword'
  return null
})
const submitted = ref(false)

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
    refreshSummary()
  } catch (err) {
    fail(err)
  } finally {
    creating.value = false
  }
}

/* ---------- roles ---------- */
const busyUser = ref<string | null>(null)

function replaceUser(next: AdminUser) {
  users.value = users.value.map((u) => (u.id === next.id ? next : u))
}

async function changeRole(target: AdminUser, event: Event) {
  const select = event.target as HTMLSelectElement
  const role = select.value as AdminUser['role']
  if (role === target.role) return
  busyUser.value = target.id
  try {
    replaceUser(await api.updateUser(target.id, { role }))
    toast.success(t('admin.roleToast', { name: target.name }))
    refreshSummary()
  } catch (err) {
    select.value = target.role // put the control back to what the server still has
    fail(err)
  } finally {
    busyUser.value = null
  }
}

/* ---------- course access ---------- */
const editingId = ref<string | null>(null)
const selected = ref<Set<string>>(new Set())
const savingAccess = ref(false)
const editing = computed(() => users.value.find((u) => u.id === editingId.value) ?? null)

function openAccess(target: AdminUser) {
  editingId.value = target.id
  selected.value = new Set(target.courseIds)
}

function toggleCourse(id: string) {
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
    refreshSummary()
  } catch (err) {
    fail(err)
  } finally {
    savingAccess.value = false
  }
}

/* ---------- publishing ---------- */
const busyCourse = ref<string | null>(null)

async function togglePublished(course: AdminCourse) {
  busyCourse.value = course.id
  try {
    const next = await api.setCoursePublished(course.id, !course.published)
    courses.value = courses.value.map((c) => (c.id === next.id ? next : c))
    toast.success(t(next.published ? 'admin.publishedToast' : 'admin.unpublishedToast', { title: next.title }))
    refreshSummary()
  } catch (err) {
    fail(err)
  } finally {
    busyCourse.value = null
  }
}

const stats = computed(() =>
  overview.value
    ? [
        { key: 'statUsers', value: overview.value.userCount },
        { key: 'statAdmins', value: overview.value.adminCount },
        { key: 'statCourses', value: `${overview.value.publishedCourseCount}/${overview.value.courseCount}` },
        { key: 'statRestricted', value: overview.value.restrictedCourseCount }
      ]
    : []
)
</script>

<template>
  <div class="mx-auto max-w-5xl px-6 py-10">
    <div class="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold tracking-tight">{{ t('admin.title') }}</h1>
        <p class="mt-1.5 max-w-xl text-sm text-muted">{{ t('admin.subtitle') }}</p>
      </div>
      <UiButton variant="primary" @click="showCreate = !showCreate">
        <UserPlus :size="15" :stroke-width="2" aria-hidden="true" />
        {{ t('admin.newUser') }}
      </UiButton>
    </div>

    <p v-if="loadError" class="card mt-6 px-5 py-4 text-sm text-problem-ink" role="alert">
      {{ t('admin.loadError') }}
      <UiButton size="sm" class="ml-2" @click="load()">{{ t('admin.retry') }}</UiButton>
    </p>

    <dl v-if="stats.length" class="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
      <div v-for="s in stats" :key="s.key" class="card px-4 py-3">
        <dt class="text-label text-muted">{{ t(`admin.${s.key}`) }}</dt>
        <dd class="mt-1 text-2xl font-bold tabular-nums">{{ s.value }}</dd>
      </div>
    </dl>

    <!-- Create user -->
    <form v-if="showCreate" class="card mt-6 grid gap-4 p-5 sm:grid-cols-2" novalidate @submit.prevent="createUser">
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
          <option value="USER">{{ t('auth.roleUser') }}</option>
          <option value="SYSTEM_ADMIN">{{ t('auth.roleAdmin') }}</option>
        </select>
      </UiField>
      <div class="flex gap-3 sm:col-span-2">
        <UiButton type="submit" variant="primary" :loading="creating">{{ t('admin.create') }}</UiButton>
        <UiButton @click="showCreate = false">{{ t('admin.cancel') }}</UiButton>
      </div>
    </form>

    <!-- Users -->
    <section class="mt-8" aria-labelledby="admin-users">
      <h2 id="admin-users" class="mb-3 text-base font-bold">{{ t('admin.usersHeading') }}</h2>
      <div class="card overflow-x-auto">
        <table class="w-full min-w-[640px] text-left text-sm">
          <thead class="border-b border-line text-xs uppercase tracking-wide text-muted">
            <tr>
              <th class="px-5 py-3 font-medium">{{ t('admin.colName') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('admin.colRole') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('admin.colSignIn') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('admin.colCourses') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-divider">
            <tr v-if="loading"><td colspan="4" class="px-5 py-6 text-muted">{{ t('admin.loading') }}</td></tr>
            <tr v-for="u in users" :key="u.id" class="transition-colors hover:bg-line-soft">
              <td class="px-5 py-3">
                <p class="truncate font-medium text-ink">{{ u.name }}<span v-if="u.id === me?.id" class="ml-1.5 text-label text-muted">({{ t('admin.you') }})</span></p>
                <p class="truncate text-label text-muted">{{ u.email }}</p>
              </td>
              <td class="px-5 py-3">
                <select
                  class="field !w-auto !py-1"
                  :value="u.role"
                  :disabled="u.id === me?.id || busyUser === u.id"
                  :aria-label="`${t('admin.colRole')}: ${u.name}`"
                  @change="changeRole(u, $event)"
                >
                  <option value="USER">{{ t('auth.roleUser') }}</option>
                  <option value="SYSTEM_ADMIN">{{ t('auth.roleAdmin') }}</option>
                </select>
              </td>
              <td class="px-5 py-3">
                <div class="flex flex-wrap gap-1.5">
                  <UiTag v-if="u.hasPassword"><KeyRound :size="11" :stroke-width="2" aria-hidden="true" />{{ t('admin.password') }}</UiTag>
                  <UiTag v-if="u.hasGoogle">Google</UiTag>
                </div>
              </td>
              <td class="px-5 py-3">
                <template v-if="u.role === 'SYSTEM_ADMIN'">
                  <span class="text-label text-muted">{{ t('admin.allCourses') }}</span>
                </template>
                <UiButton v-else size="sm" @click="openAccess(u)">
                  {{ u.courseIds.length ? t('admin.assignedCount', { n: u.courseIds.length }) : t('admin.noAssignments') }}
                </UiButton>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Access editor -->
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

    <!-- Courses -->
    <section class="mt-8" aria-labelledby="admin-courses">
      <h2 id="admin-courses" class="mb-3 text-base font-bold">{{ t('admin.coursesHeading') }}</h2>
      <div class="card overflow-x-auto">
        <table class="w-full min-w-[640px] text-left text-sm">
          <thead class="border-b border-line text-xs uppercase tracking-wide text-muted">
            <tr>
              <th class="px-5 py-3 font-medium">{{ t('admin.colCourse') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('admin.colAccess') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('admin.colStatus') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-divider">
            <tr v-for="c in courses" :key="c.id" class="transition-colors hover:bg-line-soft">
              <td class="px-5 py-3">
                <p class="truncate font-medium text-ink">{{ c.title }}</p>
                <p class="text-label text-muted">{{ t('admin.lessonCount', { n: c.lessonCount }) }}</p>
              </td>
              <td class="px-5 py-3">
                <UiTag v-if="c.assignedUserCount" tone="orange"><Lock :size="11" :stroke-width="2" aria-hidden="true" />{{ t('admin.restrictedTo', { n: c.assignedUserCount }) }}</UiTag>
                <UiTag v-else><Globe :size="11" :stroke-width="2" aria-hidden="true" />{{ t('admin.openToAll') }}</UiTag>
              </td>
              <td class="px-5 py-3">
                <UiButton size="sm" :variant="c.published ? 'secondary' : 'primary'" :loading="busyCourse === c.id" @click="togglePublished(c)">
                  {{ c.published ? t('admin.unpublish') : t('admin.publish') }}
                </UiButton>
                <UiTag v-if="!c.published" class="ml-2">{{ t('admin.draft') }}</UiTag>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>
