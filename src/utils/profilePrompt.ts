import type { UserProfile } from '../types/database'

/**
 * Profile is complete only when both business_name and logo_url exist and are non-empty.
 */
export const isBusinessProfileComplete = (profile: UserProfile | null): boolean => {
  if (!profile) return false
  return (
    profile.business_name != null &&
    profile.business_name.trim() !== '' &&
    profile.logo_url != null &&
    profile.logo_url.trim() !== ''
  )
}

/** In-memory flag — once per login session (cleared on sign-out). */
const shownThisLogin = new Set<string>()

export const wasProfilePromptShownThisLogin = (userId: string): boolean =>
  shownThisLogin.has(userId)

export const markProfilePromptShownThisLogin = (userId: string): void => {
  shownThisLogin.add(userId)
}

export const clearProfilePromptForLogin = (userId: string): void => {
  shownThisLogin.delete(userId)
}
