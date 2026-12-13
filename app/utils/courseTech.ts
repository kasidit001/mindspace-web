import type { Course } from '~/types/course'

export type TechId = 'ts' | 'js' | 'python' | 'node' | 'go' | 'docker' | 'react' | 'vue' | 'nuxt' | 'claude' | 'sql' | 'harness' | 'linux' | 'ai' | 'secinsight'

// Full names for tooltips/aria-labels. The logos themselves live in
// ~/utils/techLogos (official artwork, not a hand-drawn approximation).
export const TECH_LABELS: Record<TechId, string> = {
  ts: 'TypeScript',
  js: 'JavaScript',
  python: 'Python',
  node: 'Node.js',
  go: 'Go',
  docker: 'Docker',
  react: 'React',
  vue: 'Vue',
  nuxt: 'Nuxt',
  claude: 'Claude',
  sql: 'SQL',
  harness: 'Harness',
  linux: 'Linux',
  ai: 'AI',
  secinsight: 'SecInsight'
}

// Order matters: 'nuxt' is checked before the plain 'vue' pattern so a Nuxt
// course gets its own logo/category instead of falling into 'vue'.
const TECH_HINTS: Array<{ id: TechId; pattern: RegExp }> = [
  { id: 'ts', pattern: /\btypescript\b/i },
  { id: 'js', pattern: /\bjavascript\b/i },
  { id: 'python', pattern: /\bpython\b/i },
  { id: 'go', pattern: /\bgo(lang)?\b/i },
  { id: 'linux', pattern: /\b(linux|shell|bash)\b/i },
  { id: 'harness', pattern: /\bharness (agent|ai|platform)\b/i },
  { id: 'sql', pattern: /\b(sql|postgres(ql)?|database)\b/i },
  { id: 'docker', pattern: /\bdocker\b/i },
  { id: 'react', pattern: /\breact\b/i },
  { id: 'nuxt', pattern: /\bnuxt\b/i },
  { id: 'vue', pattern: /\bvue\b/i },
  { id: 'node', pattern: /\bnode(\.js)?\b/i },
  { id: 'claude', pattern: /\b(claude|agent skills?|ai agents?)\b/i },
  { id: 'ai', pattern: /\b(ai|llm)\b/i }
]

// Curated tags (assigned in the API seed) are authoritative; the title/description
// regex above is only a fallback for courses that have none. Order is priority: a
// framework or product beats the language it is written in (React > JavaScript).
const TAG_PRIORITY: Array<{ id: TechId; tags: string[] }> = [
  { id: 'nuxt', tags: ['nuxt'] },
  { id: 'vue', tags: ['vue'] },
  { id: 'react', tags: ['react'] },
  { id: 'sql', tags: ['sql', 'databases', 'postgresql'] },
  { id: 'docker', tags: ['docker'] },
  { id: 'harness', tags: ['harness'] },
  { id: 'go', tags: ['go'] },
  { id: 'node', tags: ['node.js', 'nodejs'] },
  { id: 'claude', tags: ['claude', 'ai agents'] },
  { id: 'linux', tags: ['linux', 'shell'] },
  { id: 'ai', tags: ['ai', 'llm'] },
  { id: 'ts', tags: ['typescript'] },
  { id: 'js', tags: ['javascript'] },
  { id: 'python', tags: ['python'] }
]

export function getCourseTech(course: Pick<Course, 'title' | 'descriptionEn'> & { tags?: Array<{ name: string }> }): TechId {
  // Every SecInsight course shares the SecInsight mark, whatever stack it teaches.
  if (/\bsecinsight\b/i.test(course.title)) return 'secinsight'
  // Harness (the DevOps platform) has no curated tag; its courses are tagged 'AI Agents', which would otherwise read as Claude.
  if (/\bharness (agent|ai|platform)\b/i.test(course.title)) return 'harness'
  const names = new Set((course.tags ?? []).map((t) => t.name.toLowerCase()))
  if (names.size) {
    for (const entry of TAG_PRIORITY) if (entry.tags.some((t) => names.has(t))) return entry.id
  }
  const text = `${course.title} ${course.descriptionEn ?? ''}`
  for (const hint of TECH_HINTS) {
    if (hint.pattern.test(text)) return hint.id
  }
  return 'ts'
}

export type CourseCategory = 'languages' | 'frontend' | 'backend' | 'databases' | 'devops' | 'ai'

/** Display order everywhere categories are listed: the languages first, then
 *  the layers of a stack from the browser down to the data, then operations,
 *  then AI tooling. */
export const CATEGORY_ORDER: CourseCategory[] = ['languages', 'frontend', 'backend', 'databases', 'devops', 'ai']

// Curated tags (assigned in the API seed) are authoritative. A course takes the
// first category in this list that any of its tags belongs to, so a course about
// AI agents on a DevOps platform is "ai", and a React course is "frontend" even
// though JavaScript is also tagged.
const TAG_CATEGORY: Array<{ category: CourseCategory; tags: string[] }> = [
  { category: 'ai', tags: ['ai agents', 'claude', 'llm'] },
  { category: 'frontend', tags: ['react', 'vue', 'nuxt', 'frontend', 'css', 'html'] },
  { category: 'databases', tags: ['sql', 'databases', 'postgresql', 'database'] },
  { category: 'devops', tags: ['docker', 'devops', 'kubernetes', 'ci/cd'] },
  { category: 'backend', tags: ['backend', 'node.js', 'nodejs', 'go', 'api'] },
  { category: 'languages', tags: ['typescript', 'javascript', 'python'] }
]

// Fallback for a course whose tech guess is only a default: the title says
// what layer it is (e.g. "SecInsight API", "SecInsight UI").
const TITLE_CATEGORY: Array<{ category: CourseCategory; pattern: RegExp }> = [
  { category: 'ai', pattern: /\b(ai|agents?|llm|claude)\b/i },
  { category: 'frontend', pattern: /\b(ui|frontend|front-end|css|html)\b/i },
  { category: 'databases', pattern: /\b(sql|database|postgres(ql)?)\b/i },
  { category: 'devops', pattern: /\b(devops|docker|kubernetes|ci\/cd)\b/i },
  { category: 'backend', pattern: /\b(api|backend|server|microservices?)\b/i }
]

// Last resort, derived from the technology guess above.
const TECH_CATEGORY: Record<TechId, CourseCategory> = {
  react: 'frontend',
  vue: 'frontend',
  nuxt: 'frontend',
  node: 'backend',
  go: 'backend',
  docker: 'devops',
  ts: 'languages',
  js: 'languages',
  python: 'languages',
  claude: 'ai',
  sql: 'databases',
  harness: 'ai',
  linux: 'devops',
  ai: 'ai',
  secinsight: 'backend'
}

export function getCourseCategory(course: Parameters<typeof getCourseTech>[0]): CourseCategory {
  const names = new Set((course.tags ?? []).map((t) => t.name.toLowerCase()))
  if (names.size) {
    for (const entry of TAG_CATEGORY) if (entry.tags.some((t) => names.has(t))) return entry.category
  }
  for (const entry of TITLE_CATEGORY) if (entry.pattern.test(course.title)) return entry.category
  return TECH_CATEGORY[getCourseTech(course)]
}
