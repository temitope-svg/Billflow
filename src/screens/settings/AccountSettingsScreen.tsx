import React, { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { SettingsStackParams } from '../../navigation/types'
import { useAuth } from '../../hooks/useAuth'
import { supabase } from '../../lib/supabase'

type Props = {
  navigation: NativeStackNavigationProp<SettingsStackParams, 'AccountSettings'>
}

export default function AccountSettingsScreen({ navigation }: Props) {
  const { user } = useAuth()

  const [newEmail, setNewEmail] = useState(user?.email ?? '')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)

  const [savingEmail, setSavingEmail] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)

  const handleChangeEmail = async () => {
    if (!newEmail.trim() || newEmail === user?.email) return
    setSavingEmail(true)
    const { error } = await supabase.auth.updateUser({ email: newEmail.trim() })
    setSavingEmail(false)
    if (error) { Alert.alert('Error', error.message); return }
    Alert.alert('Check your inbox', 'A confirmation link was sent to your new email address.')
  }

  const handleChangePassword = async () => {
    if (!newPassword) { Alert.alert('Required', 'Enter a new password'); return }
    if (newPassword.length < 8) { Alert.alert('Too short', 'Password must be at least 8 characters'); return }
    if (newPassword !== confirmPassword) { Alert.alert('Mismatch', 'Passwords do not match'); return }
    setSavingPassword(true)
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    setSavingPassword(false)
    if (error) { Alert.alert('Error', error.message); return }
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
    Alert.alert('Done', 'Password updated successfully')
  }

  const handleSignOut = () => {
    Alert.alert('Sign out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => supabase.auth.signOut() },
    ])
  }

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete account',
      'This will permanently delete your account and all documents. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete account',
          style: 'destructive',
          onPress: () => Alert.alert('Contact support', 'Please email support@invoicio.app to delete your account.'),
        },
      ],
    )
  }

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.navBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 4 }}>
          <Text style={s.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={s.navTitle}>Account settings</Text>
        <View style={{ width: 28 }} />
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

          {/* Email */}
          <Text style={s.sectionTitle}>EMAIL</Text>
          <View style={s.card}>
            <Text style={s.label}>Email address</Text>
            <View style={s.inputRow}>
              <TextInput
                style={s.input}
                value={newEmail}
                onChangeText={setNewEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
            <TouchableOpacity
              style={[s.smallBtn, (savingEmail || newEmail === user?.email) && { opacity: 0.5 }]}
              onPress={handleChangeEmail}
              disabled={savingEmail || newEmail === user?.email}
            >
              {savingEmail
                ? <ActivityIndicator color="#fff" size="small" />
                : <Text style={s.smallBtnText}>Update email</Text>}
            </TouchableOpacity>
          </View>

          {/* Password */}
          <Text style={s.sectionTitle}>PASSWORD</Text>
          <View style={s.card}>
            <View style={s.pwField}>
              <Text style={s.label}>New password</Text>
              <View style={s.inputRow}>
                <TextInput
                  style={[s.input, { flex: 1 }]}
                  value={newPassword}
                  onChangeText={setNewPassword}
                  secureTextEntry={!showNew}
                  placeholder="At least 8 characters"
                  placeholderTextColor="#94A3B8"
                  autoCapitalize="none"
                />
                <TouchableOpacity onPress={() => setShowNew(v => !v)} style={{ padding: 10 }}>
                  <Text style={{ color: '#94A3B8', fontSize: 13 }}>{showNew ? 'Hide' : 'Show'}</Text>
                </TouchableOpacity>
              </View>
            </View>
            <View style={s.pwField}>
              <Text style={s.label}>Confirm password</Text>
              <TextInput
                style={s.input}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showNew}
                placeholder="Repeat new password"
                placeholderTextColor="#94A3B8"
                autoCapitalize="none"
              />
            </View>
            <TouchableOpacity
              style={[s.smallBtn, savingPassword && { opacity: 0.5 }]}
              onPress={handleChangePassword}
              disabled={savingPassword}
            >
              {savingPassword
                ? <ActivityIndicator color="#fff" size="small" />
                : <Text style={s.smallBtnText}>Change password</Text>}
            </TouchableOpacity>
          </View>

          {/* Sign out */}
          <Text style={s.sectionTitle}>SESSION</Text>
          <TouchableOpacity style={s.outlineBtn} onPress={handleSignOut}>
            <Text style={s.outlineBtnText}>Sign out</Text>
          </TouchableOpacity>

          {/* Danger zone */}
          <Text style={[s.sectionTitle, { color: '#EF4444' }]}>DANGER ZONE</Text>
          <TouchableOpacity style={s.dangerBtn} onPress={handleDeleteAccount}>
            <Text style={s.dangerBtnText}>Delete account</Text>
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F8FAFC' },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backArrow: { fontSize: 22, color: '#64748B' },
  navTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  scroll: { padding: 20 },
  sectionTitle: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.8,
    marginTop: 20,
    marginBottom: 10,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    gap: 12,
  },
  label: { fontSize: 12, fontWeight: '500', color: '#374151', marginBottom: 4 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  input: {
    flex: 1,
    height: 44,
    paddingHorizontal: 14,
    fontSize: 14,
    color: '#0F172A',
  },
  pwField: { gap: 4 },
  smallBtn: {
    backgroundColor: '#4F46E5',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  smallBtnText: { fontSize: 13, fontWeight: '600', color: '#FFFFFF' },
  outlineBtn: {
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  outlineBtnText: { fontSize: 14, fontWeight: '600', color: '#64748B' },
  dangerBtn: {
    borderWidth: 1.5,
    borderColor: '#FCA5A5',
    borderRadius: 12,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF1F1',
  },
  dangerBtnText: { fontSize: 14, fontWeight: '600', color: '#DC2626' },
})
