/** Reactive CSS media query. False during SSR and before mount, so markup that
 *  depends on it must be something the server can safely leave out. */
export function useMediaQuery(query: string) {
  const matches = ref(false)
  let list: MediaQueryList | null = null
  const update = () => { matches.value = !!list?.matches }

  onMounted(() => {
    list = window.matchMedia(query)
    update()
    list.addEventListener('change', update)
  })
  onBeforeUnmount(() => list?.removeEventListener('change', update))

  return matches
}
