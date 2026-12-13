export interface AdminUser {
  id: string
  name: string
  email: string
  role: 'SYSTEM_ADMIN' | 'USER'
  hasPassword: boolean
  hasGoogle: boolean
  createdAt: string
  /** Courses this user is assigned to. A course with any assignment is restricted to them (and admins). */
  courseIds: string[]
}

export interface AdminCourse {
  id: string
  title: string
  slug: string
  published: boolean
  lessonCount: number
  /** 0 = open to everyone (once published). */
  assignedUserCount: number
}

export interface AdminOverview {
  userCount: number
  adminCount: number
  courseCount: number
  publishedCourseCount: number
  restrictedCourseCount: number
}
