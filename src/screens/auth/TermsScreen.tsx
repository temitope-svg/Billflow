import React from 'react'
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { ChevronLeft } from 'lucide-react-native'

type Navigation = { goBack: () => void }

const SECTIONS = [
  {
    title: '1. Acceptance',
    body: 'By creating a Billflow account you agree to these Terms of Service. Billflow is a mobile app for creating and managing business documents such as estimates, invoices, and receipts.',
  },
  {
    title: '2. Your account',
    body: 'You are responsible for keeping your login credentials secure and for all activity under your account. Provide accurate business and contact information when using the app.',
  },
  {
    title: '3. Your content',
    body: 'You retain ownership of the documents, client data, and business information you store in Billflow. You grant us only the rights needed to host, process, and display that content so the app can function.',
  },
  {
    title: '4. Acceptable use',
    body: 'Do not use Billflow for unlawful purposes, to send fraudulent invoices, or to upload content that infringes the rights of others. We may suspend accounts that abuse the service.',
  },
  {
    title: '5. Service availability',
    body: 'We aim to keep Billflow reliable but do not guarantee uninterrupted access. Features may change as the product improves.',
  },
  {
    title: '6. Termination',
    body: 'You may delete your account at any time from Account settings. We may terminate or suspend access if these terms are violated.',
  },
  {
    title: '7. Contact',
    body: 'Questions about these terms? Email support@billflow.app',
  },
]

export default function TermsScreen() {
  const navigation = useNavigation<Navigation>()
  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.navBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 4 }}>
          <ChevronLeft size={22} color="#64748B" />
        </TouchableOpacity>
        <Text style={s.navTitle}>Terms of Service</Text>
        <View style={{ width: 28 }} />
      </View>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <Text style={s.updated}>Last updated: July 2026</Text>
        {SECTIONS.map(section => (
          <View key={section.title} style={s.section}>
            <Text style={s.sectionTitle}>{section.title}</Text>
            <Text style={s.body}>{section.body}</Text>
          </View>
        ))}
        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  )
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  navTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  scroll: { padding: 20 },
  updated: { fontSize: 12, color: '#94A3B8', marginBottom: 16 },
  section: { marginBottom: 18 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A', marginBottom: 6 },
  body: { fontSize: 14, color: '#475569', lineHeight: 22 },
})
