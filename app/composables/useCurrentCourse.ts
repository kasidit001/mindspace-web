/** The course that owns the lesson in the URL — what the rail, the drawer and
 *  the lesson page all describe. `null` away from a lesson, or while loading. */
export function useCurrentCourse() {
  const route = useRoute()
  const { data: courses } = useCourses()
  return computed(() => {
    const lessonId = route.params.lessonId as string | undefined
    return (courses.value ?? []).find((c) => c.lessons.some((l) => l.id === lessonId)) ?? null
  })
}
