import { defineStore } from 'pinia'

const STORAGE_KEY = 'mindspace:practice'
const DAY_MS = 24 * 60 * 60 * 1000
const RETRY_MS = 10 * 60 * 1000

export interface PracticeCard {
  /** When the drill is next due, epoch ms. */
  due: number
  /** Current gap in days (0 = failed, retry soon). */
  interval: number
  /** SM-2 ease factor, 1.3–2.8. */
  ease: number
  reps: number
  lapses: number
  last: number
  lastPass: boolean
}

const dayKey = (ms: number) => new Date(ms).toISOString().slice(0, 10)

/**
 * Spaced-repetition schedule for practice drills, kept in localStorage like the
 * rest of the learner's progress (per browser — there is no server-side
 * schedule yet). A pass pushes the next review out (1d, 3d, then × ease); a
 * miss resets it to a retry in ten minutes and lowers the ease, so what you get
 * wrong comes back sooner. A "never seen" drill has no card and counts as new.
 */
export const usePracticeStore = defineStore('practice', {
  state: () => ({
    cards: {} as Record<string, PracticeCard>,
    /** Answers recorded per local-calendar day: { 'YYYY-MM-DD': { done, correct } }. */
    days: {} as Record<string, { done: number; correct: number }>
  }),
  getters: {
    isDue: (state) => (id: string, now = Date.now()) => !state.cards[id] || state.cards[id]!.due <= now,
    seen: (state) => (id: string) => id in state.cards,
    /** Distinct days with at least one answer ending today or yesterday. */
    streak: (state): number => {
      const today = dayKey(Date.now())
      let cursor = state.days[today] ? Date.now() : Date.now() - DAY_MS
      let streak = 0
      while (state.days[dayKey(cursor)]) {
        streak++
        cursor -= DAY_MS
      }
      return streak
    },
    todayCount: (state) => state.days[dayKey(Date.now())]?.done ?? 0
  },
  actions: {
    load() {
      if (!import.meta.client) return
      try {
        const raw = localStorage.getItem(STORAGE_KEY)
        const parsed = raw ? JSON.parse(raw) : {}
        this.cards = parsed.cards ?? {}
        this.days = parsed.days ?? {}
      } catch {
        this.cards = {}
        this.days = {}
      }
    },
    /** Records one answer — call once per drill per session (the first attempt). */
    record(id: string, pass: boolean, now = Date.now()) {
      const prev = this.cards[id]
      const card: PracticeCard = prev
        ? { ...prev }
        : { due: now, interval: 0, ease: 2.3, reps: 0, lapses: 0, last: now, lastPass: pass }
      if (pass) {
        card.reps += 1
        card.interval = card.reps === 1 ? 1 : card.reps === 2 ? 3 : Math.round(Math.max(card.interval, 1) * card.ease)
        card.ease = Math.min(2.8, card.ease + 0.05)
        card.due = now + card.interval * DAY_MS
      } else {
        card.lapses += 1
        card.reps = 0
        card.interval = 0
        card.ease = Math.max(1.3, card.ease - 0.2)
        card.due = now + RETRY_MS
      }
      card.last = now
      card.lastPass = pass
      this.cards = { ...this.cards, [id]: card }

      const key = dayKey(now)
      const day = this.days[key] ?? { done: 0, correct: 0 }
      this.days = { ...this.days, [key]: { done: day.done + 1, correct: day.correct + (pass ? 1 : 0) } }
      this.persist()
    },
    persist() {
      if (!import.meta.client) return
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ cards: this.cards, days: this.days }))
      } catch {
        // localStorage unavailable — the schedule just won't persist.
      }
    }
  }
})
