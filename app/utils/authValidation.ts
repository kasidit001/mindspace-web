// Field rules shared by the login and signup forms. Each returns an i18n key
// (under `auth.`) for the first problem found, or null when the value is fine.
// Mirrors the API's own limits (email shape, 6+ character password); the API
// stays the authority, this just gives feedback before a round trip.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateEmail(v: string): string | null {
  const value = v.trim()
  if (!value) return 'auth.emailRequired'
  return EMAIL.test(value) ? null : 'auth.emailInvalid'
}

export function validatePassword(v: string): string | null {
  if (!v) return 'auth.passwordRequired'
  return v.length < 6 ? 'auth.passwordTooShort' : null
}

export function validateName(v: string): string | null {
  return v.trim() ? null : 'auth.nameRequired'
}

export function validateConfirm(password: string, confirm: string): string | null {
  if (!confirm) return 'auth.confirmRequired'
  return confirm === password ? null : 'auth.passwordMismatch'
}
