import React, { useState } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, Alert } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { ChevronLeft, Mail, Lock } from 'lucide-react-native'
import { AuthStackParams } from '../../navigation/types'
import { supabase } from '../../lib/supabase'
import { AUTH_REDIRECT_URL } from '../../constants/deepLinking'
import AuthInput from '../../components/auth/AuthInput'

type Props = {
  navigation: NativeStackNavigationProp<AuthStackParams, 'ForgotPassword'>
}

export default function ForgotPasswordScreen({ navigation }: Props) {
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  const handleSend = async () => {
    if (!email.trim()) { setEmailError('Email is required'); return }
    if (!/\S+@\S+\.\S+/.test(email)) { setEmailError('Enter a valid email'); return }
    setEmailError('')
    setLoading(true)
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: AUTH_REDIRECT_URL,
    })
    setLoading(false)
    if (error) {
      Alert.alert('Error', error.message)
    } else {
      setSent(true)
    }
  }

  if (sent) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.sentContainer}>
          <View style={styles.mailIcon}>
            <Mail size={30} color="#4F46E5" />
          </View>
          <Text style={styles.sentTitle}>Check your email</Text>
          <Text style={styles.sentDesc}>
            We sent a reset link to{'\n'}
            <Text style={styles.emailHighlight}>{email}</Text>
          </Text>
          <TouchableOpacity style={styles.primary} onPress={() => { setSent(false); setEmail('') }}>
            <Text style={styles.primaryText}>Resend link</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={styles.backLink}>
              Back to <Text style={styles.link}>Log in</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={styles.backRow}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <ChevronLeft size={18} color="#4F46E5" />
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          <View style={styles.lockIcon}>
            <Lock size={26} color="#4F46E5" />
          </View>
          <Text style={styles.title}>Reset password</Text>
          <Text style={styles.desc}>
            Enter your email and we'll send{'\n'}a reset link to your inbox.
          </Text>

          <View style={{ width: '100%', marginTop: 16 }}>
            <AuthInput
              label="Email address"
              placeholder="you@example.com"
              value={email}
              onChangeText={setEmail}
              error={emailError}
              keyboardType="email-address"
            />
          </View>

          <TouchableOpacity
            style={[styles.primary, loading && styles.primaryDisabled]}
            onPress={handleSend}
            disabled={loading}
          >
            <Text style={styles.primaryText}>{loading ? 'Sending…' : 'Send reset link'}</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.bottomLink} onPress={() => navigation.navigate('Login')}>
          <Text style={styles.backLink}>
            Remembered it? <Text style={styles.link}>Log in</Text>
          </Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  backRow: { paddingHorizontal: 20, paddingTop: 8 },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
  backText: { fontSize: 14, color: '#4F46E5', fontWeight: '500' },
  content: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 32,
    gap: 8,
  },
  lockIcon: {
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
  bottomLink: { paddingBottom: 20, alignItems: 'center' },
  backLink: { fontSize: 13, color: '#64748B' },
  link: { color: '#4F46E5', fontWeight: '600' },
  // Sent state
  sentContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 12,
  },
  mailIcon: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  sentTitle: { fontSize: 20, fontWeight: '700', color: '#0F172A', letterSpacing: -0.3 },
  sentDesc: { fontSize: 14, color: '#64748B', textAlign: 'center', lineHeight: 22 },
  emailHighlight: { color: '#4F46E5', fontWeight: '600' },
})
