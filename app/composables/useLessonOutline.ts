export interface OutlineEntry {
  id: string
  text: string
  level: 2 | 3
}

/** The headings of the rendered lesson and the one being read. The Markdown
 *  renders asynchronously, so the list is read from the DOM and refreshed
 *  whenever the content changes. */
export function useLessonOutline(content: Ref<HTMLElement | null>, scroller: Ref<HTMLElement | null>) {
  const entries = ref<OutlineEntry[]>([])
  const activeId = ref<string | null>(null)
  // How far below the top of the reading pane a heading counts as "reached".
  const REACHED = 96

  // The section the reader asked for. At the very end several headings are on
  // screen at once, and the chosen one should stay marked.
  let chosen: string | null = null
  const forgetChoice = () => { chosen = null }
  const INPUT_EVENTS = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const

  function trackActive() {
    const pane = scroller.value
    if (!pane || !entries.value.length) {
      activeId.value = null
      return
    }
    const limit = pane.getBoundingClientRect().top + REACHED
    let current = entries.value[0]!.id
    for (const entry of entries.value) {
      const el = document.getElementById(entry.id)
      if (el && el.getBoundingClientRect().top <= limit) current = entry.id
    }
    // The last sections of a lesson may be too short to ever reach the top.
    const atEnd = pane.scrollTop > 0 && pane.scrollTop + pane.clientHeight >= pane.scrollHeight - 2
    activeId.value = atEnd ? chosen ?? entries.value.at(-1)!.id : current
  }

  function collect() {
    const headings = content.value?.querySelectorAll<HTMLElement>('h2[id], h3[id]') ?? []
    entries.value = [...headings].map((el) => ({
      id: el.id,
      text: el.textContent?.trim() ?? '',
      level: el.tagName === 'H3' ? 3 : 2
    }))
    trackActive()
  }

  function jumpTo(id: string) {
    const pane = scroller.value
    const el = document.getElementById(id)
    if (!pane || !el) return
    // Scroll only the reading pane: scrollIntoView would also move its
    // clipped ancestors.
    const top = pane.scrollTop + el.getBoundingClientRect().top - pane.getBoundingClientRect().top - 16
    pane.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
    chosen = id
    activeId.value = id
  }

  let observer: MutationObserver | null = null

  watch(content, (el) => {
    observer?.disconnect()
    observer = null
    if (!el) {
      entries.value = []
      return
    }
    observer = new MutationObserver(collect)
    observer.observe(el, { childList: true, subtree: true })
    collect()
  }, { flush: 'post' })

  function listen(pane: HTMLElement, on: boolean) {
    const method = on ? 'addEventListener' : 'removeEventListener'
    pane[method]('scroll', trackActive, { passive: true })
    for (const type of INPUT_EVENTS) pane[method](type, forgetChoice, { passive: true })
  }

  watch(scroller, (pane, previous) => {
    if (previous) listen(previous, false)
    if (pane) listen(pane, true)
  }, { flush: 'post' })

  onBeforeUnmount(() => {
    observer?.disconnect()
    if (scroller.value) listen(scroller.value, false)
  })

  return { entries, activeId, jumpTo }
}
