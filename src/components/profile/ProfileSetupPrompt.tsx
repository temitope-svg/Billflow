import React, { useEffect, useState } from 'react'
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs'
import { useAuth } from '../../hooks/useAuth'
import { getProfile } from '../../services/profile'
import { UserProfile } from '../../types/database'
import { MainTabParams } from '../../navigation/types'
import { navigateToBusinessProfile } from '../../navigation/navigationHelpers'
import { BusinessProfileSetupModal } from './BusinessProfileSetupModal'
import {
  isBusinessProfileComplete,
  markProfilePromptShownThisLogin,
  wasProfilePromptShownThisLogin,
} from '../../utils/profilePrompt'

type TabNav = BottomTabNavigationProp<MainTabParams>

interface ProfileSetupPromptProps {
  /** Must be the Main tab navigator — do not use useNavigation() from the tab bar. */
  navigation: TabNav
}

/**
 * Shows the business profile setup modal once per login when name or logo is missing.
 * Mount inside the custom TabBar and pass its `navigation` prop.
 */
export function ProfileSetupPrompt({ navigation }: ProfileSetupPromptProps) {
  const { user } = useAuth()
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!user) {
      setLoading(false)
      return
    }
    getProfile(user.id).then(({ data }) => {
      if (data) setProfile(data as unknown as UserProfile)
      setLoading(false)
    })
  }, [user])

  useEffect(() => {
    if (loading || !profile || !user) return

    if (isBusinessProfileComplete(profile)) {
      setOpen(false)
      return
    }

    if (wasProfilePromptShownThisLogin(user.id)) return

    markProfilePromptShownThisLogin(user.id)
    setOpen(true)
  }, [profile, loading, user?.id])

  return (
    <BusinessProfileSetupModal
      open={open}
      onSkip={() => setOpen(false)}
      onClose={() => setOpen(false)}
      onSetup={() => {
        navigateToBusinessProfile(navigation)
      }}
    />
  )
}
