import React from 'react'
import { NavigationContainer } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { RootStackParams } from './types'
import { useAuth } from '../hooks/useAuth'
import AuthStack from './AuthStack'
import MainTabs from './MainTabs'
import CreateStack from './CreateStack'
import { View, ActivityIndicator } from 'react-native'

const Stack = createNativeStackNavigator<RootStackParams>()

function LoadingScreen() {
  return (
    <View style={{ flex: 1, backgroundColor: '#0F172A', alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator color="#4F46E5" size="large" />
    </View>
  )
}

export default function Navigation() {
  const { session, loading } = useAuth()

  if (loading) return <LoadingScreen />

  return (
    <NavigationContainer>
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
