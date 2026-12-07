/** Localized course and tag names. The API stores one English title per course
 *  and no tag translations, so Thai names live in locales/ keyed by slug and
 *  anything not listed (e.g. a newly added course) falls back to the API text. */
export function useCourseLabels() {
  const { t, te } = useLanguage()
  const slugify = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return {
    courseTitle: (slug: string, fallback: string) => (te(`courseTitles.${slug}`) ? t(`courseTitles.${slug}`) : fallback),
    tagLabel: (tag: { slug?: string; name: string }) => {
      const key = `tags.${tag.slug ?? slugify(tag.name)}`
      return te(key) ? t(key) : tag.name
    }
  }
}
