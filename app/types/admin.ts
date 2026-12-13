/** Every permission the API knows (mindspace-api src/utils/permissions.ts). */
export const PERMISSIONS = [
  'dashboard.view',
  'users.manage',
  'roles.manage',
  'courses.manage',
  'lessons.manage',
  'labs.manage',
  'menus.manage',
  'settings.manage'
] as const

export type Permission = (typeof PERMISSIONS)[number]

/** The i18n key segment of a permission: translation paths split on dots, so `users.manage` is `users_manage`. */
export const permKey = (permission: string) => permission.replace('.', '_')

export interface AdminUser {
  id: number
  name: string
  email: string
  role: string
  hasPassword: boolean
  hasGoogle: boolean
  createdAt: string
  /** Courses this user is assigned to. A course with any assignment is restricted to them (and admins). */
  courseIds: number[]
}

export interface AdminCourse {
  id: number
  title: string
  slug: string
  descriptionEn: string | null
  descriptionTh: string | null
  published: boolean
  lessonCount: number
  /** 0 = open to everyone (once published). */
  assignedUserCount: number
}

export interface AdminCourseInput {
  title?: string
  slug?: string
  descriptionEn?: string | null
  descriptionTh?: string | null
  published?: boolean
}

/** A count is null when the signed-in role may not see that section. */
export interface AdminOverview {
  userCount: number | null
  adminCount: number | null
  roleCount: number | null
  courseCount: number | null
  publishedCourseCount: number | null
  restrictedCourseCount: number | null
  lessonCount: number | null
  labCount: number | null
  menuCount: number | null
}

export interface AdminRole {
  id: number
  name: string
  description: string | null
  permissions: string[]
  isSystem: boolean
  userCount: number
}

export type ContentType = 'article' | 'video' | 'advlab' | 'ctf'

export interface AdminLessonRow {
  id: number
  courseId: number
  courseTitle: string
  titleEn: string
  titleTh: string | null
  slug: string
  order: number
  contentType: ContentType
  sectionEn: string | null
  sectionTh: string | null
  labCount: number
}

export interface AdminLesson extends AdminLessonRow {
  contentEn: string
  contentTh: string | null
  labs: AdminLab[]
}

export interface AdminLessonInput {
  titleEn?: string
  titleTh?: string | null
  slug?: string
  contentEn?: string
  contentTh?: string | null
  contentType?: ContentType
  sectionEn?: string | null
  sectionTh?: string | null
}

export type LabKind = 'code' | 'sql' | 'quiz' | 'predict'

/** One lab as stored on a lesson. Only the fields its `kind` reads are filled. */
export interface AdminLab {
  id: string
  title: string
  kind?: LabKind
  instructions: string
  starterCode: string
  testCode?: string
  hint: string | null
  level?: 'beginner' | 'intermediate' | 'advanced'
  solution?: string
  explanation?: string
  setupSql?: string
  expected?: { columns: string[]; rows: unknown[][] }
  orderMatters?: boolean
  options?: string[]
  answerIndex?: number
  snippet?: string
  expectedOutput?: string[]
  th?: Record<string, unknown>
}

export type MenuArea = 'main' | 'admin'

export interface AdminMenu {
  id: number
  key: string
  area: MenuArea
  labelEn: string
  labelTh: string | null
  path: string
  icon: string
  permission: string | null
  sortOrder: number
  visible: boolean
  isSystem: boolean
}

export interface AdminMenuInput {
  key?: string
  area?: MenuArea
  labelEn?: string
  labelTh?: string | null
  path?: string
  icon?: string
  permission?: string | null
  visible?: boolean
}

/** A navigation entry as /api/menu returns it, already filtered for this viewer. */
export interface MenuView {
  key: string
  area: MenuArea
  labelEn: string
  labelTh: string | null
  path: string
  icon: string
}

export interface SystemSettings {
  siteName: string
  allowSignup: boolean
  announcement: string
}

/** A lab being edited: the stored fields plus text forms of the list/JSON fields. */
export interface LabDraft extends AdminLab {
  optionsText: string
  expectedOutputText: string
  expectedJson: string
}
