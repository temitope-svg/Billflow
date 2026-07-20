import React, { useEffect, useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { launchImageLibrary } from 'react-native-image-picker'
import { ChevronLeft, User } from 'lucide-react-native'
import { SettingsStackParams } from '../../navigation/types'
import { useAuth } from '../../hooks/useAuth'
import { supabase } from '../../lib/supabase'
import { uploadAvatar, deleteFile } from '../../services/storage'
import { deleteAccount, signOut } from '../../services/auth'
import { clearProfilePromptForLogin } from '../../utils/profilePrompt'
import { showAlert } from '../../components/AppAlert'

type Props = {
  navigation: NativeStackNavigationProp<SettingsStackParams, 'AccountSettings'>
}

export default function AccountSettingsScreen({ navigation }: Props) {
  const { user } = useAuth()
  const [hydrated, setHydrated] = useState(false)

  const [fullName, setFullName] = useState('')
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [avatarLoadFailed, setAvatarLoadFailed] = useState(false)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [savingName, setSavingName] = useState(false)

  const [newEmail, setNewEmail] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showNew, setShowNew] = useState(false)

  const [savingEmail, setSavingEmail] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)

  // useAuth() resolves the session asynchronously, so `user` is still null on
  // first render — hydrate the fields once it loads instead of only at mount.
  // Guarded by `hydrated` so a later user refresh (e.g. after saving) doesn't
  // clobber whatever the user is mid-typing in another field.
  useEffect(() => {
    if (!user || hydrated) return
    setFullName(user.user_metadata?.full_name ?? '')
    setAvatarUrl(user.user_metadata?.avatar_url ?? null)
    setNewEmail(user.email ?? '')
    setHydrated(true)
  }, [user, hydrated])

  const handleRemoveAvatar = () => {
    if (!user || !avatarUrl) return
    showAlert('Remove photo', 'Remove your profile photo?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          setUploadingAvatar(true)
          try {
            await deleteFile('avatars', user.id, 'avatar.jpg')
            const { error } = await supabase.auth.updateUser({ data: { avatar_url: null } })
            if (error) throw error
            setAvatarUrl(null)
            setAvatarLoadFailed(false)
          } catch (e: any) {
            showAlert('Error', e?.message ?? 'Could not remove photo')
          } finally {
            setUploadingAvatar(false)
          }
        },
      },
    ])
  }

  const handleUploadAvatar = async () => {
    if (!user) return
    const result = await launchImageLibrary({ mediaType: 'photo', quality: 0.8, selectionLimit: 1 })
    if (result.didCancel) return
    if (result.errorCode) { showAlert('Error', result.errorMessage ?? 'Could not open photo library'); return }
    const asset = result.assets?.[0]
    if (!asset?.uri) return

    setUploadingAvatar(true)
    try {
      const response = await fetch(asset.uri)
      const data = await response.arrayBuffer()
      const { url, error } = await uploadAvatar(user.id, data, asset.type ?? 'image/jpeg')
      if (error) throw error
      const { error: updateError } = await supabase.auth.updateUser({ data: { avatar_url: url } })
      if (updateError) throw updateError
      setAvatarUrl(url)
      setAvatarLoadFailed(false)
    } catch (e: any) {
      showAlert('Error', e?.message ?? 'Failed to upload photo')
    } finally {
      setUploadingAvatar(false)
    }
  }

  const handleSaveName = async () => {
    if (!fullName.trim()) { showAlert('Required', 'Enter your name'); return }
    setSavingName(true)
    const { error } = await supabase.auth.updateUser({ data: { full_name: fullName.trim() } })
    setSavingName(false)
    if (error) { showAlert('Error', error.message); return }
    showAlert('Saved', 'Your name has been updated')
  }

  const handleChangeEmail = async () => {
    if (!newEmail.trim() || newEmail === user?.email) return
    setSavingEmail(true)
    const { error } = await supabase.auth.updateUser({ email: newEmail.trim() })
    setSavingEmail(false)
    if (error) { showAlert('Error', error.message); return }
    showAlert('Check your inbox', 'A confirmation link was sent to your new email address.')
  }

  const handleChangePassword = async () => {
    if (!newPassword) { showAlert('Required', 'Enter a new password'); return }
    if (newPassword.length < 8) { showAlert('Too short', 'Password must be at least 8 characters'); return }
    if (newPassword !== confirmPassword) { showAlert('Mismatch', 'Passwords do not match'); return }
    setSavingPassword(true)
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    setSavingPassword(false)
    if (error) { showAlert('Error', error.message); return }
    setNewPassword('')
    setConfirmPassword('')
    showAlert('Done', 'Password updated successfully')
  }

  const handleSignOut = () => {
    showAlert('Sign out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: () => {
          if (user) clearProfilePromptForLogin(user.id)
          void supabase.auth.signOut()
        },
      },
    ])
  }

  const handleDeleteAccount = () => {
    showAlert(
      'Delete account',
      'This will permanently delete your account and all documents. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete account',
          style: 'destructive',
          onPress: async () => {
            const { error } = await deleteAccount()
            if (error) {
              showAlert('Could not delete account', error.message)
              return
            }
            await signOut()
          },
        },
      ],
    )
  }

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.navBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 4 }}>
          <ChevronLeft size={22} color="#64748B" />
        </TouchableOpacity>
        <Text style={s.navTitle}>Account settings</Text>
        <View style={{ width: 28 }} />
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

          {/* Avatar */}
          <View style={s.avatarSection}>
            <TouchableOpacity style={s.avatarBox} onPress={handleUploadAvatar} disabled={uploadingAvatar} activeOpacity={0.7}>
              {uploadingAvatar ? (
                <ActivityIndicator color="#4F46E5" />
              ) : avatarUrl && !avatarLoadFailed ? (
                <Image
                  source={{ uri: avatarUrl }}
                  style={s.avatarImage}
                  resizeMode="cover"
                  onError={() => setAvatarLoadFailed(true)}
                />
              ) : (
                <User size={28} color="#818CF8" />
              )}
            </TouchableOpacity>
            <TouchableOpacity onPress={handleUploadAvatar} disabled={uploadingAvatar}>
              <Text style={s.avatarBtn}>{avatarUrl ? 'Change photo' : 'Upload photo'}</Text>
            </TouchableOpacity>
            {avatarUrl && (
              <TouchableOpacity onPress={handleRemoveAvatar} disabled={uploadingAvatar}>
                <Text style={s.avatarRemove}>Remove photo</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Name */}
          <Text style={s.sectionTitle}>PROFILE</Text>
          <View style={s.card}>
            <Text style={s.label}>Full name</Text>
            <View style={s.inputRow}>
              <TextInput
                style={s.input}
                value={fullName}
                onChangeText={setFullName}
                placeholder="Your name"
                placeholderTextColor="#94A3B8"
                autoCapitalize="words"
              />
            </View>
            <TouchableOpacity
              style={[s.smallBtn, (savingName || !fullName.trim()) && { opacity: 0.5 }]}
              onPress={handleSaveName}
              disabled={savingName || !fullName.trim()}
            >
              {savingName
                ? <ActivityIndicator color="#fff" size="small" />
                : <Text style={s.smallBtnText}>Save name</Text>}
            </TouchableOpacity>
          </View>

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
  navTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  scroll: { padding: 20 },
  avatarSection: { alignItems: 'center', paddingVertical: 12, gap: 8 },
  avatarBox: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#C7D2FE',
    borderStyle: 'dashed',
    overflow: 'hidden',
  },
  avatarImage: { width: '100%', height: '100%' },
  avatarBtn: { fontSize: 13, fontWeight: '600', color: '#4F46E5' },
  avatarRemove: { fontSize: 13, fontWeight: '500', color: '#DC2626', marginTop: 6 },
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
