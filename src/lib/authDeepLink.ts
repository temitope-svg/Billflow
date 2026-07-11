import { supabase } from './supabase'
import { AUTH_CALLBACK_PATH, AUTH_REDIRECT_URL } from '../constants/deepLinking'

export type AuthCallbackType = 'recovery' | 'signup' | 'magiclink' | 'invite' | null

export interface AuthCallbackResult {
  handled: boolean
  type: AuthCallbackType
  error: string | null
}

const parseParamString = (url: string): URLSearchParams => {
  const hashIdx = url.indexOf('#')
  if (hashIdx >= 0) return new URLSearchParams(url.slice(hashIdx + 1))
  const queryIdx = url.indexOf('?')
  if (queryIdx >= 0) return new URLSearchParams(url.slice(queryIdx + 1))
  return new URLSearchParams()
}

export const isAuthCallbackUrl = (url: string): boolean =>
  url.includes(AUTH_CALLBACK_PATH)

const STALE_AUTH_ERRORS = [
  'refresh token not found',
  'invalid refresh token',
  'code has expired',
  'code verifier',
  'already been used',
  'invalid grant',
]

export const isStaleAuthError = (message: string): boolean => {
  const lower = message.toLowerCase()
  return STALE_AUTH_ERRORS.some(fragment => lower.includes(fragment))
}

const hasAuthPayload = (params: URLSearchParams): boolean =>
  !!(params.get('code') || params.get('access_token') || params.get('error') || params.get('error_description'))

export const handleAuthCallbackUrl = async (url: string): Promise<AuthCallbackResult> => {
  if (!isAuthCallbackUrl(url)) {
    return { handled: false, type: null, error: null }
  }

  const params = parseParamString(url)
  if (!hasAuthPayload(params)) {
    // Bare bilflow://auth/callback with no tokens — ignore stale launch intents.
    return { handled: false, type: null, error: null }
  }

  const authError = params.get('error_description') ?? params.get('error')
  if (authError) {
    return { handled: true, type: null, error: authError }
  }

  const accessToken = params.get('access_token')
  const refreshToken = params.get('refresh_token')
  const code = params.get('code')
  const type = (params.get('type') as AuthCallbackType) ?? null

  // Already signed in — skip re-processing a replayed callback URL.
  const { data: { session } } = await supabase.auth.getSession()
  if (session) {
    return { handled: true, type, error: null }
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (error) return { handled: true, type: null, error: error.message }
    return { handled: true, type, error: null }
  }

  if (!accessToken || !refreshToken) {
    return { handled: true, type: null, error: 'Invalid auth link — missing session tokens.' }
  }

  const { error } = await supabase.auth.setSession({
    access_token: accessToken,
    refresh_token: refreshToken,
  })
  if (error) return { handled: true, type: null, error: error.message }

  return { handled: true, type, error: null }
}

export { AUTH_REDIRECT_URL }
