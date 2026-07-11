import React, { useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { Check } from 'lucide-react-native'
import { AuthStackParams } from '../../navigation/types'
import { supabase } from '../../lib/supabase'
import AuthInput from '../../components/auth/AuthInput'
import GoogleSignInButton from '../../components/auth/GoogleSignInButton'
import { useGoogleSignIn } from '../../hooks/useGoogleSignIn'
import { AUTH_REDIRECT_URL } from '../../constants/deepLinking'

type Props = {
  navigation: NativeStackNavigationProp<AuthStackParams, 'Register'>
}

export default function RegisterScreen({ navigation }: Props) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string; confirmPassword?: string; terms?: string }>({})
  const { signIn: signInWithGoogle, loading: googleLoading } = useGoogleSignIn()

  const validate = () => {
    const e: typeof errors = {}
    if (!name.trim()) e.name = 'Full name is required'
    if (!email.trim()) e.email = 'Email is required'
    else if (!/\S+@\S+\.\S+/.test(email)) e.email = 'Enter a valid email'
    if (password.length < 8) e.password = 'Password must be at least 8 characters'
    if (!confirmPassword) e.confirmPassword = 'Please confirm your password'
    else if (confirmPassword !== password) e.confirmPassword = 'Passwords do not match'
    if (!agreed) e.terms = 'You must accept the terms'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleRegister = async () => {
    if (!validate()) return
    setLoading(true)
    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: name.trim() },
        emailRedirectTo: AUTH_REDIRECT_URL,
      },
    })
    setLoading(false)
    if (error) {
      Alert.alert('Sign up failed', error.message)
    }
    // On success, useAuth detects the session and switches to MainTabs automatically
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <Text style={styles.heading}>Create account</Text>
            <Text style={styles.sub}>Start managing your documents</Text>
          </View>

          <AuthInput
            label="Full name"
            placeholder="Temitope Adeyemi"
            value={name}
            onChangeText={setName}
            error={errors.name}
            autoCapitalize="words"
          />
          <AuthInput
            label="Email"
            placeholder="you@example.com"
            value={email}
            onChangeText={setEmail}
            error={errors.email}
            keyboardType="email-address"
          />
          <AuthInput
            label="Password"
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
          {confirmPassword !== password && (
            <Text style={styles.hint}>Both passwords must match exactly before you can proceed.</Text>
          )}

          <TouchableOpacity style={styles.termsRow} onPress={() => setAgreed(!agreed)} activeOpacity={0.7}>
            <View style={[styles.checkbox, agreed && styles.checkboxActive]}>
              {agreed && <Check size={12} color="#FFFFFF" strokeWidth={3} />}
            </View>
            <Text style={styles.termsText}>
              I agree to the{' '}
              <Text style={styles.link} onPress={() => navigation.navigate('Terms')}>Terms</Text>
              {' '}and{' '}
              <Text style={styles.link} onPress={() => navigation.navigate('Privacy')}>Privacy Policy</Text>
            </Text>
          </TouchableOpacity>
          {errors.terms && <Text style={styles.fieldError}>{errors.terms}</Text>}

          <TouchableOpacity
            style={[styles.primary, (loading || googleLoading) && styles.primaryDisabled]}
            onPress={handleRegister}
            disabled={loading || googleLoading}
          >
            <Text style={styles.primaryText}>{loading ? 'Creating account…' : 'Create account'}</Text>
          </TouchableOpacity>

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or</Text>
            <View style={styles.dividerLine} />
          </View>

          <GoogleSignInButton
            onPress={signInWithGoogle}
            loading={googleLoading}
            disabled={loading}
          />

          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={styles.loginLink}>
              Already have an account? <Text style={styles.link}>Log in</Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  scroll: { padding: 24, paddingTop: 32, flexGrow: 1 },
  header: { marginBottom: 24 },
  heading: { fontSize: 22, fontWeight: '700', color: '#0F172A', letterSpacing: -0.3 },
  sub: { fontSize: 13, color: '#64748B', marginTop: 2 },
  termsRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 4 },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkboxActive: { backgroundColor: '#4F46E5', borderColor: '#4F46E5' },
  termsText: { flex: 1, fontSize: 13, color: '#64748B', lineHeight: 20 },
  link: { color: '#4F46E5', fontWeight: '500' },
  fieldError: { fontSize: 12, color: '#EF4444', marginBottom: 10, marginTop: -2 },
  hint: { fontSize: 12, color: '#94A3B8', marginTop: -8, marginBottom: 14 },
  primary: {
    backgroundColor: '#4F46E5',
    borderRadius: 12,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  primaryDisabled: { opacity: 0.6 },
  primaryText: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 16 },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#E2E8F0' },
  dividerText: { fontSize: 13, color: '#94A3B8' },
  loginLink: { fontSize: 13, color: '#64748B', textAlign: 'center', paddingBottom: 8 },
})
