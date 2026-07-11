import { supabase } from '../lib/supabase'
import { AUTH_REDIRECT_URL } from '../constants/deepLinking'

export const signUp = (email: string, password: string, fullName?: string) =>
  supabase.auth.signUp({
    email,
    password,
    options: {
      data: fullName ? { full_name: fullName } : undefined,
      emailRedirectTo: AUTH_REDIRECT_URL,
    },
  })

export const signIn = (email: string, password: string) =>
  supabase.auth.signInWithPassword({ email, password })

export const signOut = () =>
  supabase.auth.signOut()

export const resetPassword = (email: string) =>
  supabase.auth.resetPasswordForEmail(email, { redirectTo: AUTH_REDIRECT_URL })

export const deleteAccount = () =>
  supabase.rpc('delete_user_account')

export const getSession = () =>
  supabase.auth.getSession()

export { signInWithGoogle, isGoogleAuthConfigured } from './googleAuth'
