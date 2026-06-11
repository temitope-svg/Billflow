import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { DocumentsStackParams } from '../types'
import DocumentsListScreen from '../../screens/documents/DocumentsListScreen'
import DocumentDetailScreen from '../../screens/documents/DocumentDetailScreen'

const Stack = createNativeStackNavigator<DocumentsStackParams>()

export default function DocumentsStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="DocumentsList" component={DocumentsListScreen} />
      <Stack.Screen name="DocumentDetail" component={DocumentDetailScreen} />
    </Stack.Navigator>
  )
}
