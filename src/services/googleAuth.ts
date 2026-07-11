import { Linking } from 'react-native'
import { supabase } from '../lib/supabase'
import { AUTH_REDIRECT_URL } from '../constants/deepLinking'

// Google auth is configured in Supabase Dashboard (not in the app .env).
// The browser OAuth flow redirects back via bilflow://auth/callback.
export const isGoogleAuthConfigured = () => true

export const configureGoogleSignIn = () => {}

export class GoogleSignInCancelledError extends Error {
  constructor() {
    super('cancelled')
    this.name = 'GoogleSignInCancelledError'
  }
}

export const signInWithGoogle = async () => {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: AUTH_REDIRECT_URL,
      skipBrowserRedirect: true,
    },
  })

  if (error) throw error
  if (!data?.url) throw new Error('Could not start Google Sign-In')

  const canOpen = await Linking.canOpenURL(data.url)
  if (!canOpen) throw new Error('Cannot open browser for Google Sign-In')

  await Linking.openURL(data.url)
}

export const getGoogleSignInErrorMessage = (error: unknown): string | null => {
  if (error instanceof GoogleSignInCancelledError) return null
  if (error instanceof Error) return error.message
  return 'Google Sign-In failed'
}
