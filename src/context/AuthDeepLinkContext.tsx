import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { Linking } from 'react-native'
import { showAlert } from '../components/AppAlert'
import { AuthCallbackType, handleAuthCallbackUrl, isStaleAuthError } from '../lib/authDeepLink'
import { supabase } from '../lib/supabase'

interface AuthDeepLinkContextValue {
  pendingRecovery: boolean
  clearPendingRecovery: () => void
}

const AuthDeepLinkContext = createContext<AuthDeepLinkContextValue | null>(null)

export function AuthDeepLinkProvider({ children }: { children: React.ReactNode }) {
  const [pendingRecovery, setPendingRecovery] = useState(false)
  const lastUrlRef = useRef<string | null>(null)

  const processUrl = useCallback(async (url: string | null) => {
    if (!url || url === lastUrlRef.current) return
    lastUrlRef.current = url

    const result = await handleAuthCallbackUrl(url)
    if (!result.handled) return

    if (result.error) {
      // Old OAuth / email links are often replayed on cold start — don't alarm the user.
      if (isStaleAuthError(result.error)) {
        await supabase.auth.signOut()
        return
      }
      showAlert('Sign-in link failed', result.error)
      return
    }

    if (result.type === 'recovery') {
      setPendingRecovery(true)
      return
    }

    if (result.type === 'signup') {
      showAlert('Email confirmed', 'Your account is ready. Welcome to Billflow!')
    }
  }, [])

  useEffect(() => {
    Linking.getInitialURL().then(processUrl)

    const subscription = Linking.addEventListener('url', ({ url }) => {
      processUrl(url)
    })

    const { data: { subscription: authSub } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setPendingRecovery(true)
      }
    })

    return () => {
      subscription.remove()
      authSub.unsubscribe()
    }
  }, [processUrl])

  const clearPendingRecovery = useCallback(() => setPendingRecovery(false), [])

  const value = useMemo(
    () => ({ pendingRecovery, clearPendingRecovery }),
    [pendingRecovery, clearPendingRecovery],
  )

  return (
    <AuthDeepLinkContext.Provider value={value}>
      {children}
    </AuthDeepLinkContext.Provider>
  )
}

export const useAuthDeepLink = (): AuthDeepLinkContextValue => {
  const ctx = useContext(AuthDeepLinkContext)
  if (!ctx) {
    throw new Error('useAuthDeepLink must be used within AuthDeepLinkProvider')
  }
  return ctx
}

export type { AuthCallbackType }
