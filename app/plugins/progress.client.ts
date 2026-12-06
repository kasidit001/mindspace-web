export default defineNuxtPlugin(() => {
  // Hydrate lesson-completion state from localStorage on app start (client-only).
  const progress = useProgressStore()
  progress.load()
  usePracticeStore().load()

  // Lesson progress follows the account: pull/merge it when a session
  // appears (login, or the stored session restored on reload), and drop the
  // browser copy when it ends.
  const { token } = useAuth()
  watch(token, (now, before) => {
    if (now) void progress.syncRemote()
    else if (before) progress.clearLocal()
  }, { immediate: true })
})
