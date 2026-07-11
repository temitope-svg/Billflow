import React from 'react'
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { ChevronLeft } from 'lucide-react-native'

type Navigation = { goBack: () => void }

const SECTIONS = [
  {
    title: '1. Overview',
    body: 'Billflow respects your privacy. This policy explains what we collect, why we collect it, and how you can control your data.',
  },
  {
    title: '2. Information we collect',
    body: 'We store account details (email, name), business profile information, client records, and documents you create in the app. Authentication is handled through Supabase.',
  },
  {
    title: '3. How we use information',
    body: 'Your data is used to provide document creation, storage, PDF generation, sharing, and account management. We do not sell your personal information.',
  },
  {
    title: '4. Storage & security',
    body: 'Data is stored in secure cloud infrastructure with access controls. You are responsible for safeguarding access to your device and account credentials.',
  },
  {
    title: '5. Sharing',
    body: 'Documents and PDFs are only shared when you explicitly choose to download, copy a link, or share through another app on your device.',
  },
  {
    title: '6. Your rights',
    body: 'You can update your profile, export documents, and delete your account from within the app. Deleting your account permanently removes your stored data.',
  },
  {
    title: '7. Contact',
    body: 'Privacy questions? Email support@billflow.app',
  },
]

export default function PrivacyScreen() {
  const navigation = useNavigation<Navigation>()
  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.navBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 4 }}>
          <ChevronLeft size={22} color="#64748B" />
        </TouchableOpacity>
        <Text style={s.navTitle}>Privacy Policy</Text>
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
