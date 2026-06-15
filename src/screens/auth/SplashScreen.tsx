import React from 'react'
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { AuthStackParams } from '../../navigation/types'
import BillflowLogo from '../../components/auth/BillflowLogo'

type Props = {
  navigation: NativeStackNavigationProp<AuthStackParams, 'Splash'>
}

export default function SplashScreen({ navigation }: Props) {
  return (
    <SafeAreaView style={styles.safe}>

      <View style={styles.center}>
        <BillflowLogo size={150} />
        <Text style={styles.name}>
          Bill<Text style={styles.accent}>flow</Text>
        </Text>
        <Text style={styles.tagline}>
          Estimates · <Text style={styles.accent}>Invoices</Text> · Receipts
        </Text>
      </View>

      <View style={styles.buttons}>
        <TouchableOpacity
          style={styles.primary}
          activeOpacity={0.8}
          onPress={() => navigation.navigate('Onboarding')}
        >
          <Text style={styles.primaryText}>Get started</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.outline}
          activeOpacity={0.7}
          onPress={() => navigation.navigate('Login')}
        >
          <Text style={styles.outlineText}>Log in</Text>
        </TouchableOpacity>
      </View>

    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF', paddingHorizontal: 24 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  name: { fontSize: 26, fontWeight: '700', color: '#0F172A', letterSpacing: -0.5 },
  accent: { color: '#5B50E7' },
  tagline: { fontSize: 15, color: '#64748B' },
  buttons: { paddingBottom: 12, gap: 10 },
  primary: {
    backgroundColor: '#5B50E7',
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
