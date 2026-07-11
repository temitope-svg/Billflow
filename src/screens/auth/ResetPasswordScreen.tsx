import React, { useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Lock } from 'lucide-react-native'
import { supabase } from '../../lib/supabase'
import AuthInput from '../../components/auth/AuthInput'
import { showAlert } from '../../components/AppAlert'

type Props = {
  onComplete: () => void
}

export default function ResetPasswordScreen({ onComplete }: Props) {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<{ password?: string; confirmPassword?: string }>({})

  const validate = () => {
    const next: typeof errors = {}
    if (password.length < 8) next.password = 'Password must be at least 8 characters'
    if (!confirmPassword) next.confirmPassword = 'Please confirm your password'
    else if (confirmPassword !== password) next.confirmPassword = 'Passwords do not match'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSave = async () => {
    if (!validate()) return
    setLoading(true)
    const { error } = await supabase.auth.updateUser({ password })
    setLoading(false)

    if (error) {
      showAlert('Error', error.message)
      return
    }

    showAlert('Password updated', 'Your password has been reset. You are now signed in.')
    onComplete()
  }

  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <View style={s.content}>
          <View style={s.icon}>
            <Lock size={26} color="#4F46E5" />
          </View>
          <Text style={s.title}>Set new password</Text>
          <Text style={s.desc}>
            Choose a new password for your Billflow account.
          </Text>

          <View style={{ width: '100%', marginTop: 16 }}>
            <AuthInput
              label="New password"
              placeholder="Min. 8 characters"
              value={password}
              onChangeText={setPassword}
              error={errors.password}
              isPassword
            />
            <AuthInput
              label="Confirm password"
              placeholder="Re-enter your password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              error={errors.confirmPassword}
              isPassword
            />
          </View>

          <TouchableOpacity
            style={[s.primary, loading && s.primaryDisabled]}
            onPress={handleSave}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={s.primaryText}>Update password</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  content: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 48,
    gap: 8,
  },
  icon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  title: { fontSize: 20, fontWeight: '700', color: '#0F172A', letterSpacing: -0.3 },
  desc: { fontSize: 14, color: '#64748B', textAlign: 'center', lineHeight: 22 },
  primary: {
    width: '100%',
    backgroundColor: '#4F46E5',
    borderRadius: 12,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  primaryDisabled: { opacity: 0.6 },
  primaryText: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
})
