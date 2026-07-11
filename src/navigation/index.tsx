import React from 'react'
import { NavigationContainer } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { RootStackParams } from './types'
import { useAuth } from '../hooks/useAuth'
import { AuthDeepLinkProvider, useAuthDeepLink } from '../context/AuthDeepLinkContext'
import AuthStack from './AuthStack'
import MainTabs from './MainTabs'
import CreateStack from './CreateStack'
import ResetPasswordScreen from '../screens/auth/ResetPasswordScreen'
import { View } from 'react-native'
import Loader from '../components/Loader'
import { linking } from './linking'

const Stack = createNativeStackNavigator<RootStackParams>()

function LoadingScreen() {
  return (
    <View style={{ flex: 1, backgroundColor: '#0F172A' }}>
      <Loader style={{ flex: 1 }} />
    </View>
  )
}

function NavigationRoot() {
  const { session, loading } = useAuth()
  const { pendingRecovery, clearPendingRecovery } = useAuthDeepLink()

  if (loading) return <LoadingScreen />

  if (session && pendingRecovery) {
    return (
      <NavigationContainer linking={linking}>
        <ResetPasswordScreen onComplete={clearPendingRecovery} />
      </NavigationContainer>
    )
  }

  return (
    <NavigationContainer linking={linking}>
      {session ? (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Main" component={MainTabs} />
          <Stack.Screen
            name="CreateFlow"
            component={CreateStack}
            options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
          />
        </Stack.Navigator>
      ) : (
        <AuthStack />
      )}
    </NavigationContainer>
  )
}

export default function Navigation() {
  return (
    <AuthDeepLinkProvider>
      <NavigationRoot />
    </AuthDeepLinkProvider>
  )
}
