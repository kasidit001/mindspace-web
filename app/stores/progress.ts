import { defineStore } from 'pinia'

const STORAGE_KEY = 'mindspace:completed-lessons'
const HINTS_STORAGE_KEY = 'mindspace:used-hints'
const DAY_MS = 24 * 60 * 60 * 1000

/**
 * Tracks which lessons the learner has viewed/completed, persisted to
 * localStorage. There's no backend support for progress yet, so this is
 * purely client-side (per-browser). Each entry also records the ISO
 * timestamp of completion (or '' for entries migrated from the older
 * array-only format, which never recorded one) so a real streak — not a
 * fabricated one — can be computed from genuine completion events. Compare
 * to mindspace-api's getDashboard.usecase.ts, which does the same
 * distinct-day bucketing once progress is server-side.
 */
export const useProgressStore = defineStore('progress', {
  state: () => ({
    completed: {} as Record<string, string>,
    /** Lab ids whose hint has been revealed — keyed by lab id (unique
     * across lessons, see the `id` field on LessonLab), not by lesson. */
    hintsUsed: {} as Record<string, true>
  }),
  getters: {
    isCompleted: (state) => (lessonId: number) => String(lessonId) in state.completed,
    hasUsedHint: (state) => (labId: string) => labId in state.hintsUsed,
    hintsUsedCount: (state) => Object.keys(state.hintsUsed).length,
    /** Consecutive-day count ending today or yesterday, from real completion
     * timestamps only — entries with no known date (pre-migration) don't count. */
    streakDays: (state): number => {
      const days = Object.values(state.completed)
        .filter(Boolean)
        .map((iso) => Math.floor(new Date(iso).getTime() / DAY_MS))
        .filter((day) => !Number.isNaN(day))
      if (!days.length) return 0

      const uniqueDays = Array.from(new Set(days)).sort((a, b) => b - a)
      const today = Math.floor(Date.now() / DAY_MS)
      const mostRecent = uniqueDays[0]!
      if (mostRecent !== today && mostRecent !== today - 1) return 0

      let streak = 0
      let expected = mostRecent
      for (const day of uniqueDays) {
        if (day === expected) {
          streak++
          expected--
        } else if (day < expected) {
          break
        }
      }
      return streak
    }
  },
  actions: {
    load() {
      if (!import.meta.client) return
      try {
        const raw = localStorage.getItem(STORAGE_KEY)
        if (!raw) {
          this.completed = {}
        } else {
          const parsed = JSON.parse(raw)
          // Migrate the old `string[]` shape (no timestamps) to the record
          // shape, so existing progress isn't lost — just undated.
          const saved: Record<string, string> = Array.isArray(parsed)
            ? Object.fromEntries(parsed.map((id: string) => [id, '']))
            : parsed
          // Lesson ids are integers now. Keys saved under the old UUID ids no longer
          // match any lesson, so drop them instead of trying to upload them.
          this.completed = Object.fromEntries(Object.entries(saved).filter(([id]) => /^\d+$/.test(id)))
        }
      } catch {
        this.completed = {}
      }
      try {
        const raw = localStorage.getItem(HINTS_STORAGE_KEY)
        this.hintsUsed = raw ? JSON.parse(raw) : {}
      } catch {
        this.hintsUsed = {}
      }
    },
    markCompleted(lessonId: number) {
      if (String(lessonId) in this.completed) return
      this.completed = { ...this.completed, [String(lessonId)]: new Date().toISOString() }
      this.persist()
      void this.pushRemote(lessonId)
      if (import.meta.client) useToast().success(useLanguage().t('toast.lessonCompleted'))
    },
    /** Records one completion on the server (POST /api/lessons/:id/complete,
     *  an upsert). Silent no-op when logged out; a failure leaves the local
     *  copy in place and the next syncRemote() retries it. */
    async pushRemote(lessonId: number) {
      if (!import.meta.client) return
      const { token } = useAuth()
      if (!token.value) return
      try {
        await $fetch(`/api/lessons/${lessonId}/complete`, {
          method: 'POST',
          baseURL: useRuntimeConfig().public.apiBase,
          headers: { Authorization: `Bearer ${token.value}` }
        })
      } catch {
        // offline or API asleep: retried on the next sync
      }
    },
    /** Merges the account's saved progress into this browser (server rows
     *  win on timestamps) and uploads any completions only this browser has,
     *  so progress made before signing in is not lost. */
    async syncRemote() {
      if (!import.meta.client) return
      const { token } = useAuth()
      const current = token.value
      if (!current) return
      let rows: Array<{ lessonId: number; completed: boolean; completedAt: string }>
      try {
        rows = await $fetch('/api/progress', {
          baseURL: useRuntimeConfig().public.apiBase,
          headers: { Authorization: `Bearer ${current}` }
        })
      } catch {
        return
      }
      if (token.value !== current) return
      const remote = new Set<number>()
      const merged = { ...this.completed }
      for (const row of rows) {
        if (!row.completed) continue
        remote.add(row.lessonId)
        merged[String(row.lessonId)] = row.completedAt
      }
      this.completed = merged
      this.persist()
      await Promise.all(Object.keys(merged).map(Number).filter((id) => !remote.has(id)).map((id) => this.pushRemote(id)))
    },
    /** Forget this browser's copy, e.g. on logout, so the next account that
     *  signs in here does not inherit (and upload) it. */
    clearLocal() {
      this.completed = {}
      this.persist()
    },
    /** Idempotent — revealing an already-revealed hint doesn't cost twice. */
    useHint(labId: string) {
      if (labId in this.hintsUsed) return
      this.hintsUsed = { ...this.hintsUsed, [labId]: true }
      this.persist()
    },
    persist() {
      if (!import.meta.client) return
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.completed))
        localStorage.setItem(HINTS_STORAGE_KEY, JSON.stringify(this.hintsUsed))
      } catch {
        // localStorage unavailable (private mode, etc.) — progress just won't persist.
      }
    }
  }
})
