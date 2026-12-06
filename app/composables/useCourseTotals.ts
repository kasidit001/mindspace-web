import type { Course } from '~/types/course'

/** Lesson-completion counts. Progress lives in localStorage, which the server
 *  can't see, so every count stays 0 until mounted to avoid a hydration
 *  mismatch. */
export function useCourseTotals() {
  const { data: courses } = useCourses()
  const progress = useProgressStore()

  const mounted = ref(false)
  onMounted(() => { mounted.value = true })

  const completedIn = (course: Course) =>
    mounted.value ? course.lessons.filter((l) => progress.isCompleted(l.id)).length : 0
  const total = computed(() => (courses.value ?? []).reduce((n, c) => n + c.lessons.length, 0))
  const completed = computed(() => (courses.value ?? []).reduce((n, c) => n + completedIn(c), 0))
  const isDone = (lessonId: string) => mounted.value && progress.isCompleted(lessonId)

  return { total, completed, completedIn, isDone }
}
