import React from 'react'
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { AuthStackParams } from '../../navigation/types'
import InvoicioLogo from '../../components/auth/InvoicioLogo'

type Props = {
  navigation: NativeStackNavigationProp<AuthStackParams, 'Splash'>
}

export default function SplashScreen({ navigation }: Props) {
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.center}>
        <InvoicioLogo size={64} />
        <Text style={styles.name}>Invoicio</Text>
        <Text style={styles.tagline}>Estimates · Invoices · Receipts</Text>
      </View>
      <View style={styles.buttons}>
        <TouchableOpacity style={styles.primary} onPress={() => navigation.navigate('Onboarding')}>
          <Text style={styles.primaryText}>Get started</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.outline} onPress={() => navigation.navigate('Login')}>
          <Text style={styles.outlineText}>Log in</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF', paddingHorizontal: 24 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  name: { fontSize: 26, fontWeight: '700', color: '#0F172A', letterSpacing: -0.5, marginTop: 4 },
  tagline: { fontSize: 13, color: '#64748B' },
  buttons: { paddingBottom: 12, gap: 10 },
  primary: {
    backgroundColor: '#4F46E5',
    borderRadius: 12,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
  outline: {
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineText: { fontSize: 16, fontWeight: '600', color: '#0F172A' },
})
