import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { SettingsStackParams } from '../types'
import SettingsHomeScreen from '../../screens/settings/SettingsHomeScreen'
import BusinessProfileScreen from '../../screens/settings/BusinessProfileScreen'
import SignatureSetupScreen from '../../screens/settings/SignatureSetupScreen'
import PreferencesScreen from '../../screens/settings/PreferencesScreen'
import AccountSettingsScreen from '../../screens/settings/AccountSettingsScreen'
import TemplateManagerScreen from '../../screens/settings/TemplateManagerScreen'
import TermsScreen from '../../screens/auth/TermsScreen'
import PrivacyScreen from '../../screens/auth/PrivacyScreen'

const Stack = createNativeStackNavigator<SettingsStackParams>()

export default function SettingsStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="SettingsHome" component={SettingsHomeScreen} />
      <Stack.Screen name="BusinessProfile" component={BusinessProfileScreen} />
      <Stack.Screen name="SignatureSetup" component={SignatureSetupScreen} />
      <Stack.Screen name="Preferences" component={PreferencesScreen} />
      <Stack.Screen name="AccountSettings" component={AccountSettingsScreen} />
      <Stack.Screen name="TemplateManager" component={TemplateManagerScreen} />
      <Stack.Screen name="Terms" component={TermsScreen} />
      <Stack.Screen name="Privacy" component={PrivacyScreen} />
    </Stack.Navigator>
  )
}
