<script setup lang="ts">
import { ArrowDown, ArrowUp, Eye, EyeOff, Lock, Plus, Trash2 } from '@lucide/vue'
import type { AdminMenu, MenuArea } from '~/types/admin'
import { PERMISSIONS, permKey } from '~/types/admin'

definePageMeta({ layout: 'admin', middleware: 'admin', permission: 'menus.manage' })

const api = useAdminApi()
const { loadSiteConfig } = useSiteConfig()

const menus = ref<AdminMenu[]>([])
const { loading, loadError, reload, fail, confirmDelete, toast, t } = useAdminPage(async () => {
  menus.value = await api.menus()
})

const AREAS: MenuArea[] = ['main', 'admin']
// Items that keep the admin console reachable: their destination and visibility are locked.
const PROTECTED = ['admin', 'admin-overview', 'admin-menus']
const byArea = (area: MenuArea) => menus.value.filter((m) => m.area === area)

/** Pushes a change to the live navigation without waiting for the next page load. */
async function afterChange() {
  await loadSiteConfig()
}

function replace(next: AdminMenu) {
  menus.value = menus.value.map((m) => (m.id === next.id ? next : m))
}

/* ---------- edit ---------- */
const editingId = ref<string | null>(null)
const form = reactive({ key: '', area: 'main' as MenuArea, labelEn: '', labelTh: '', path: '', icon: 'Circle', permission: '' })
const saving = ref(false)
const editing = computed(() => menus.value.find((m) => m.id === editingId.value) ?? null)
const showForm = ref(false)

function openNew(area: MenuArea) {
  editingId.value = null
  Object.assign(form, { key: '', area, labelEn: '', labelTh: '', path: '/', icon: 'Circle', permission: '' })
  showForm.value = true
}

function openEdit(m: AdminMenu) {
  editingId.value = m.id
  Object.assign(form, { key: m.key, area: m.area, labelEn: m.labelEn, labelTh: m.labelTh ?? '', path: m.path, icon: m.icon, permission: m.permission ?? '' })
  showForm.value = true
}

async function save() {
  if (!form.labelEn.trim() || !form.path.trim() || saving.value) return
  saving.value = true
  try {
    if (editing.value) {
      const locked = PROTECTED.includes(editing.value.key)
      replace(await api.updateMenu(editing.value.id, {
        labelEn: form.labelEn.trim(),
        labelTh: form.labelTh.trim() || null,
        icon: form.icon,
        ...(locked ? {} : { path: form.path.trim(), permission: form.permission || null })
      }))
    } else {
      menus.value = [...menus.value, await api.createMenu({
        key: form.key.trim(),
        area: form.area,
        labelEn: form.labelEn.trim(),
        labelTh: form.labelTh.trim() || null,
        path: form.path.trim(),
        icon: form.icon,
        permission: form.permission || null
      })]
    }
    toast.success(t('admin.menus.saved'))
    showForm.value = false
    await afterChange()
  } catch (err) {
    fail(err)
  } finally {
    saving.value = false
  }
}

/* ---------- visibility, order, delete ---------- */
const busy = ref<string | null>(null)

async function toggleVisible(m: AdminMenu) {
  busy.value = m.id
  try {
    replace(await api.updateMenu(m.id, { visible: !m.visible }))
    await afterChange()
  } catch (err) {
    fail(err)
  } finally {
    busy.value = null
  }
}

async function move(area: MenuArea, index: number, by: -1 | 1) {
  const list = byArea(area)
  const j = index + by
  if (j < 0 || j >= list.length) return
  const ids = list.map((m) => m.id)
  ;[ids[index], ids[j]] = [ids[j]!, ids[index]!]
  busy.value = list[index]!.id
  try {
    menus.value = await api.reorderMenus(ids)
    await afterChange()
  } catch (err) {
    fail(err)
  } finally {
    busy.value = null
  }
}

async function remove(m: AdminMenu) {
  if (!confirmDelete(t('admin.menus.confirmDelete', { label: m.labelEn }))) return
  busy.value = m.id
  try {
    await api.deleteMenu(m.id)
    menus.value = menus.value.filter((x) => x.id !== m.id)
    toast.success(t('admin.menus.deleted', { label: m.labelEn }))
    await afterChange()
  } catch (err) {
    fail(err)
  } finally {
    busy.value = null
  }
}
</script>

<template>
  <div>
    <AdminPageHeader :title="t('admin.menus.title')" :subtitle="t('admin.menus.subtitle')" />

    <p v-if="loadError" class="card mb-6 px-5 py-4 text-sm text-problem-ink" role="alert">
      {{ t('admin.loadError') }}
      <UiButton size="sm" class="ml-2" @click="reload()">{{ t('admin.retry') }}</UiButton>
    </p>

    <form v-if="showForm" class="card mb-6 grid gap-4 p-5 sm:grid-cols-2" novalidate @submit.prevent="save">
      <h2 class="text-base font-bold sm:col-span-2">{{ editing ? t('admin.menus.edit', { label: editing.labelEn }) : t('admin.menus.new') }}</h2>
      <UiField v-if="!editing" v-slot="{ id, describedBy }" :label="t('admin.menus.key')" :hint="t('admin.menus.keyHint')">
        <input :id="id" v-model="form.key" class="field font-mono" autocomplete="off" spellcheck="false" :aria-describedby="describedBy">
      </UiField>
      <UiField v-if="!editing" v-slot="{ id }" :label="t('admin.menus.area')">
        <select :id="id" v-model="form.area" class="field">
          <option v-for="a in AREAS" :key="a" :value="a">{{ t(`admin.menus.areas.${a}`) }}</option>
        </select>
      </UiField>
      <UiField v-slot="{ id }" :label="t('admin.menus.labelEn')">
        <input :id="id" v-model="form.labelEn" class="field" autocomplete="off">
      </UiField>
      <UiField v-slot="{ id }" :label="t('admin.menus.labelTh')">
        <input :id="id" v-model="form.labelTh" class="field" autocomplete="off">
      </UiField>
      <UiField v-slot="{ id, describedBy }" :label="t('admin.menus.path')" :hint="t('admin.menus.pathHint')">
        <input :id="id" v-model="form.path" class="field font-mono" autocomplete="off" spellcheck="false" :disabled="!!editing && PROTECTED.includes(editing.key)" :aria-describedby="describedBy">
      </UiField>
      <UiField v-slot="{ id }" :label="t('admin.menus.icon')">
        <select :id="id" v-model="form.icon" class="field">
          <option v-for="name in Object.keys(MENU_ICONS)" :key="name" :value="name">{{ name }}</option>
        </select>
      </UiField>
      <UiField v-slot="{ id, describedBy }" class="sm:col-span-2" :label="t('admin.menus.permission')" :hint="t('admin.menus.permissionHint')">
        <select :id="id" v-model="form.permission" class="field" :disabled="!!editing && PROTECTED.includes(editing.key)" :aria-describedby="describedBy">
          <option value="">{{ t('admin.menus.everyone') }}</option>
          <option v-for="p in PERMISSIONS" :key="p" :value="p">{{ t(`admin.perm.${permKey(p)}`) }}</option>
        </select>
      </UiField>
      <div class="flex gap-3 sm:col-span-2">
        <UiButton type="submit" variant="primary" :loading="saving" :disabled="!form.labelEn.trim() || (!editing && !form.key.trim())">{{ t('admin.save') }}</UiButton>
        <UiButton @click="showForm = false">{{ t('admin.cancel') }}</UiButton>
      </div>
    </form>

    <p v-if="loading" class="text-sm text-muted">{{ t('admin.loading') }}</p>

    <section v-for="area in AREAS" :key="area" class="mb-8" :aria-labelledby="`menu-${area}`">
      <div class="mb-2 flex items-center justify-between gap-3">
        <div>
          <h2 :id="`menu-${area}`" class="text-base font-bold">{{ t(`admin.menus.areas.${area}`) }}</h2>
          <p class="text-label text-muted">{{ t(`admin.menus.areaHelp.${area}`) }}</p>
        </div>
        <UiButton size="sm" @click="openNew(area)"><Plus :size="14" :stroke-width="2" aria-hidden="true" />{{ t('admin.menus.new') }}</UiButton>
      </div>
      <ol class="card divide-y divide-divider">
        <li v-for="(m, i) in byArea(area)" :key="m.id" class="flex items-center gap-3 px-4 py-2.5" :class="{ 'opacity-60': !m.visible }">
          <component :is="menuIcon(m.icon)" :size="16" :stroke-width="2" class="shrink-0 text-muted" aria-hidden="true" />
          <button type="button" class="min-w-0 flex-1 text-left" @click="openEdit(m)">
            <span class="block truncate font-medium text-ink">{{ m.labelEn }}<span v-if="m.labelTh" class="ml-2 font-normal text-muted">{{ m.labelTh }}</span></span>
            <span class="text-label text-muted">
              <span class="font-mono">{{ m.path }}</span> ·
              {{ m.permission ? t(`admin.perm.${permKey(m.permission)}`) : t('admin.menus.everyone') }}
            </span>
          </button>
          <UiTag v-if="PROTECTED.includes(m.key)"><Lock :size="11" :stroke-width="2" aria-hidden="true" />{{ t('admin.menus.locked') }}</UiTag>
          <UiTag v-else-if="m.isSystem">{{ t('admin.menus.builtIn') }}</UiTag>
          <div class="flex shrink-0 gap-1.5">
            <UiButton size="sm" icon :disabled="i === 0 || busy !== null" :aria-label="t('admin.moveUp')" @click="move(area, i, -1)"><ArrowUp :size="14" :stroke-width="2" aria-hidden="true" /></UiButton>
            <UiButton size="sm" icon :disabled="i === byArea(area).length - 1 || busy !== null" :aria-label="t('admin.moveDown')" @click="move(area, i, 1)"><ArrowDown :size="14" :stroke-width="2" aria-hidden="true" /></UiButton>
            <UiButton size="sm" icon :disabled="PROTECTED.includes(m.key) || busy === m.id" :aria-label="m.visible ? t('admin.menus.hide') : t('admin.menus.show')" :title="m.visible ? t('admin.menus.hide') : t('admin.menus.show')" @click="toggleVisible(m)">
              <component :is="m.visible ? Eye : EyeOff" :size="14" :stroke-width="2" aria-hidden="true" />
            </UiButton>
            <UiButton v-if="!m.isSystem" size="sm" variant="danger" icon :disabled="busy === m.id" :aria-label="t('admin.delete')" @click="remove(m)"><Trash2 :size="14" :stroke-width="2" aria-hidden="true" /></UiButton>
          </div>
        </li>
      </ol>
    </section>
  </div>
</template>
