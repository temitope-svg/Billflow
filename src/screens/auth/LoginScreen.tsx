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
import { AuthStackParams } from '../../navigation/types'
import { supabase } from '../../lib/supabase'
import InvoicioLogo from '../../components/auth/InvoicioLogo'
import AuthInput from '../../components/auth/AuthInput'

type Props = {
  navigation: NativeStackNavigationProp<AuthStackParams, 'Login'>
}

export default function LoginScreen({ navigation }: Props) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})

  const validate = () => {
    const e: typeof errors = {}
    if (!email.trim()) e.email = 'Email is required'
    if (!password) e.password = 'Password is required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleLogin = async () => {
    if (!validate()) return
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    setLoading(false)
    if (error) {
      Alert.alert('Login failed', error.message)
    }
    // On success, useAuth detects session and switches to MainTabs automatically
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.logoRow}>
            <InvoicioLogo size={44} />
            <Text style={styles.heading}>Welcome back</Text>
            <Text style={styles.sub}>Log in to your account</Text>
          </View>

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
            placeholder="Your password"
            value={password}
            onChangeText={setPassword}
            error={errors.password}
            isPassword
          />

          <TouchableOpacity style={styles.forgotRow} onPress={() => navigation.navigate('ForgotPassword')}>
            <Text style={styles.forgot}>Forgot password?</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.primary, loading && styles.primaryDisabled]}
            onPress={handleLogin}
            disabled={loading}
          >
            <Text style={styles.primaryText}>{loading ? 'Logging in…' : 'Log in'}</Text>
          </TouchableOpacity>

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or</Text>
            <View style={styles.dividerLine} />
          </View>

          <TouchableOpacity style={styles.outline}>
            <GoogleG />
            <Text style={styles.outlineText}>Continue with Google</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navigation.navigate('Register')}>
            <Text style={styles.registerLink}>
              No account? <Text style={styles.link}>Create one free</Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

function GoogleG() {
  return (
    <View style={{ width: 18, height: 18, marginRight: 8 }}>
      <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: '#E8F0FE', alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 11, fontWeight: '700', color: '#4285F4' }}>G</Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  scroll: { padding: 24, paddingTop: 32, flexGrow: 1 },
  logoRow: { alignItems: 'center', gap: 6, marginBottom: 32 },
  heading: { fontSize: 22, fontWeight: '700', color: '#0F172A', letterSpacing: -0.3, marginTop: 4 },
  sub: { fontSize: 13, color: '#64748B' },
  forgotRow: { alignItems: 'flex-end', marginBottom: 16, marginTop: -4 },
  forgot: { fontSize: 13, color: '#4F46E5', fontWeight: '500' },
  primary: {
    backgroundColor: '#4F46E5',
    borderRadius: 12,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryDisabled: { opacity: 0.6 },
  primaryText: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 16 },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#E2E8F0' },
  dividerText: { fontSize: 13, color: '#94A3B8' },
  outline: {
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  outlineText: { fontSize: 15, fontWeight: '500', color: '#0F172A' },
  link: { color: '#4F46E5', fontWeight: '600' },
  registerLink: { fontSize: 13, color: '#64748B', textAlign: 'center', paddingBottom: 8 },
})
