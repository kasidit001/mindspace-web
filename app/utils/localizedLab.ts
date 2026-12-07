import type { Lang } from '~/composables/useLanguage'
import type { LessonLab } from '~/types/course'

/** A lab with its Thai text laid over the English fields when the UI is Thai.
 *  Only prose is translated; code, SQL, tests and expected values are not.
 *  `options` is used only if it keeps the same length, so answerIndex stays valid. */
export function localizeLab(lab: LessonLab, lang: Lang): LessonLab {
  const th = lab.th
  if (lang !== 'th' || !th) return lab
  return {
    ...lab,
    title: th.title || lab.title,
    instructions: th.instructions || lab.instructions,
    hint: th.hint ?? lab.hint,
    explanation: th.explanation || lab.explanation,
    options: th.options && lab.options && th.options.length === lab.options.length ? th.options : lab.options
  }
}
