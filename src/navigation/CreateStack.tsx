import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { CreateStackParams } from './types'
import TemplatePickerScreen from '../screens/create/TemplatePickerScreen'
import DocumentDetailsScreen from '../screens/create/DocumentDetailsScreen'
import DocumentPreviewScreen from '../screens/create/DocumentPreviewScreen'
import DocumentSavedScreen from '../screens/create/DocumentSavedScreen'
import MarkPaidConfirmScreen from '../screens/create/MarkPaidConfirmScreen'

const Stack = createNativeStackNavigator<CreateStackParams>()

export default function CreateStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="TemplatePicker" component={TemplatePickerScreen} />
      <Stack.Screen name="DocumentDetails" component={DocumentDetailsScreen} />
      <Stack.Screen name="DocumentPreview" component={DocumentPreviewScreen} />
      <Stack.Screen name="DocumentSaved" component={DocumentSavedScreen} />
      <Stack.Screen name="MarkPaidConfirm" component={MarkPaidConfirmScreen} />
    </Stack.Navigator>
  )
}
