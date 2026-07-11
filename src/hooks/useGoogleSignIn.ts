import { useCallback, useState } from 'react'
import { showAlert } from '../components/AppAlert'
import {
  getGoogleSignInErrorMessage,
  signInWithGoogle,
} from '../services/googleAuth'

export function useGoogleSignIn() {
  const [loading, setLoading] = useState(false)

  const signIn = useCallback(async () => {
    if (loading) return

    setLoading(true)
    try {
      await signInWithGoogle()
      // Browser opens — session is completed when bilflow://auth/callback returns.
    } catch (error) {
      const message = getGoogleSignInErrorMessage(error)
      if (message) showAlert('Google Sign-In failed', message)
    } finally {
      setLoading(false)
    }
  }, [loading])

  return { signIn, loading, isConfigured: true }
}
