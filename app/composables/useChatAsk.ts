import type { ChatAskResult, ChatExchange } from '~/types/course'

/**
 * Drives the AI chat panel: posts questions to POST /api/chat/ask and keeps
 * a running list of question/answer exchanges (with source references).
 */
export function useChatAsk() {
  const config = useRuntimeConfig()
  const { token } = useAuth()
  const exchanges = useState<ChatExchange[]>('chat-exchanges', () => [])
  const { t } = useLanguage()

  async function ask(question: string) {
    const trimmed = question.trim()
    if (!trimmed) return

    // reactive(): the object is edited in place once the answer arrives. Edits
    // to a plain object don't trigger an update, which left the panel showing
    // its loading state although the response had come back.
    const exchange = reactive<ChatExchange>({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      question: trimmed,
      answer: '',
      references: [],
      pending: true,
      error: null
    })
    exchanges.value = [...exchanges.value, exchange]

    try {
      const result = await $fetch<ChatAskResult>('/api/chat/ask', {
        method: 'POST',
        baseURL: config.public.apiBase,
        body: { question: trimmed },
        // Lets the tutor use lessons from courses this account is assigned to.
        headers: token.value ? { Authorization: `Bearer ${token.value}` } : {}
      })
      exchange.answer = result.answer
      exchange.references = result.references
    } catch (err: any) {
      exchange.error = err?.data?.error || err?.message || t('aiAssistant.fallbackError')
    } finally {
      exchange.pending = false
    }
  }

  function clear() {
    exchanges.value = []
  }

  return { exchanges, ask, clear }
}
