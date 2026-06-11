import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { ClientsStackParams } from '../types'
import ClientsListScreen from '../../screens/clients/ClientsListScreen'

const Stack = createNativeStackNavigator<ClientsStackParams>()

export default function ClientsStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ClientsList" component={ClientsListScreen} />
    </Stack.Navigator>
  )
}
