<script setup lang="ts">
import { KeyRound, LogOut, ShieldCheck, User, GraduationCap } from '@lucide/vue'

const { t } = useLanguage()
const { user, isAdmin, canAdmin, logout } = useAuth()
const { total, completed } = useCourseTotals()
const passwordOpen = ref(false)

const initials = computed(() => {
  const parts = user.value?.name?.trim().split(/\s+/) ?? []
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase()
})
</script>

<template>
  <UiMenu>
    <template #trigger="{ attrs, toggle }">
      <button
        v-bind="attrs"
        type="button"
        class="grid size-7 place-items-center rounded-lg border-[1.5px] border-ink bg-ink text-[11px] font-extrabold text-paper shadow-[1.5px_2px_0_rgb(var(--ink)/0.35)] transition-transform duration-200 ease-spring hover:-rotate-[8deg] hover:scale-[1.06]"
        :aria-label="t('shell.account')"
        @click="toggle"
      >
        <span v-if="user && initials" aria-hidden="true">{{ initials }}</span>
        <User v-else :size="15" :stroke-width="2" aria-hidden="true" />
      </button>
      <ShellPasswordDialog v-model="passwordOpen" />
    </template>

    <template #default="{ close }">
      <template v-if="user">
        <div class="flex items-center gap-2">
          <p class="truncate font-bold">{{ user.name }}</p>
          <UiTag :tone="canAdmin ? 'action' : 'neutral'">{{ isAdmin ? t('auth.roleAdmin') : user?.role === 'USER' ? t('auth.roleUser') : user?.role }}</UiTag>
        </div>
        <p class="truncate text-label text-muted">{{ user.email }}</p>
      </template>
      <template v-else>
        <p class="font-bold">{{ t('auth.notLoggedIn') }}</p>
        <p class="mt-1 text-label text-muted">{{ t('auth.notLoggedInBody') }}</p>
        <div class="mt-3 flex gap-3">
          <UiButton to="/login" size="sm" class="flex-1">{{ t('auth.logIn') }}</UiButton>
          <UiButton to="/signup" size="sm" variant="primary" class="flex-1">{{ t('auth.signUp') }}</UiButton>
        </div>
      </template>

      <div class="mt-3 border-t border-line pt-3">
        <p class="mb-2 text-label text-muted">{{ t('progress.lessonsCompleted', { done: completed, total }) }}</p>
        <UiProgress :value="completed" :max="total" :label="t('nav.yourProgress')" />
      </div>

      <div class="mt-3 space-y-1 border-t border-line pt-2">
        <UiButton to="/my-courses" variant="quiet" size="sm" block class="!justify-start" @click="close()">
          <GraduationCap :size="15" :stroke-width="2" aria-hidden="true" />
          {{ t('dashboard.navMyCourses') }}
        </UiButton>
        <UiButton v-if="canAdmin" to="/admin" variant="quiet" size="sm" block class="!justify-start" @click="close()">
          <ShieldCheck :size="15" :stroke-width="2" aria-hidden="true" />
          {{ t('admin.title') }}
        </UiButton>
        <UiButton v-if="user" variant="quiet" size="sm" block class="!justify-start" @click="close(); passwordOpen = true">
          <KeyRound :size="15" :stroke-width="2" aria-hidden="true" />
          {{ user.hasPassword ? t('auth.changePassword') : t('auth.setPassword') }}
        </UiButton>
        <UiButton v-if="user" variant="quiet" size="sm" block class="!justify-start" @click="close(); logout()">
          <LogOut :size="15" :stroke-width="2" aria-hidden="true" />
          {{ t('auth.logOut') }}
        </UiButton>
      </div>
    </template>
  </UiMenu>
</template>
