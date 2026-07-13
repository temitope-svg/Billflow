import React from 'react'
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Linking } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { ChevronLeft } from 'lucide-react-native'

type Navigation = { goBack: () => void }

const SECTIONS = [
  {
    title: '1. Overview',
    body:
      'Billflow ("we," "our," "us") respects your privacy. This policy explains what information we collect, why we collect it, how we use it, and the choices you have. By using Billflow, you agree to the practices described here.\n\nBillflow is intended for business and invoicing use. It is not directed at children, and you must be at least 18 years old (or the age of legal majority in your jurisdiction) to create an account.',
  },
  {
    title: '2. Information We Collect',
    body:
      'Account information: email address, name, and password (managed securely via Supabase Authentication).\n\nBusiness profile information: your business name, logo, address, tax/registration details, and other information you add to personalize your invoices and documents.\n\nClient records: names, emails, addresses, and other details you enter about your own clients and customers in order to create estimates, invoices, and receipts.\n\nDocuments: the estimates, invoices, and receipts you create, along with associated metadata (amounts, dates, statuses, and document history).\n\nDevice and usage information: basic technical data such as device type, app version, and crash logs, used to maintain and improve app performance.\n\nWe do not collect more information than is necessary to provide the app\'s features.',
  },
  {
    title: '3. How We Use Information',
    body:
      'We use the information we collect to:\n\n• Create, store, and manage your estimates, invoices, and receipts\n• Generate PDF documents and enable sharing (download, link, or share sheet)\n• Maintain your account and authenticate your access\n• Provide customer support and respond to inquiries\n• Maintain and improve the security, stability, and performance of the app\n\nWe do not sell your personal information, and we do not use your data or your clients\' data for advertising.',
  },
  {
    title: '4. Your Role as Data Controller for Client Records',
    body:
      'When you add your clients\' names, contact details, or financial information to Billflow, you are the data controller for that information, and Billflow acts as a data processor storing it on your behalf. You are responsible for ensuring you have the right to collect and store your clients\' information, and for complying with any privacy laws that apply to your own business.',
  },
  {
    title: '5. Third-Party Services',
    body:
      'We rely on the following third-party services to operate Billflow. Each processes data only as needed to provide their service to us:\n\n• Supabase — Authentication, database, and secure file storage\n\nWe do not share your data with third parties for their own marketing purposes.',
  },
  {
    title: '6. Public Document Sharing',
    body:
      'Billflow allows you to share documents via a public link (billflow.app/d/{slug}). Anyone with access to this link can view the document, regardless of whether they have a Billflow account. Only share these links with intended recipients. You can generate a new link or disable sharing for a document at any time from within the app.',
  },
  {
    title: '7. Data Storage & Security',
    body:
      'Your data is stored on secure cloud infrastructure with access controls and encryption in transit. While we take reasonable measures to protect your information, no system is 100% secure, and you are responsible for safeguarding your device and account credentials (including using a strong password and not sharing your login).',
  },
  {
    title: '8. Data Retention',
    body:
      'We retain your account and document data for as long as your account remains active. If you delete your account, your data is permanently deleted from our active systems, though residual copies may persist in encrypted backups for up to 30 days before being purged.',
  },
  {
    title: '9. Your Rights',
    body:
      'Depending on your location, you may have the right to:\n\n• Access, correct, or export your data\n• Delete your account and associated data\n• Object to or restrict certain processing\n• Request a copy of your data in a portable format\n\nYou can update your profile, export your documents, or delete your account directly within the app. Deleting your account permanently removes your stored data, subject to the retention period above.\n\nIf you are located in Nigeria, these rights are provided in line with the Nigeria Data Protection Act (NDPA) 2023. If you are located in the EU/UK, you additionally have rights under GDPR. If you are located in California, you have rights under the CCPA.',
  },
  {
    title: '10. Children\'s Privacy',
    body:
      'Billflow is not intended for use by anyone under 18. We do not knowingly collect information from children. If you believe a child has provided us with personal information, contact us and we will delete it.',
  },
  {
    title: '11. Changes to This Policy',
    body:
      'We may update this policy from time to time. If we make material changes, we will notify you through the app or by email before the changes take effect. The "Last updated" date at the top reflects the most recent revision.',
  },
  {
    title: '12. Contact',
    body: 'Privacy questions or requests? Email support@billflow.app',
    email: 'support@billflow.app',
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
            {'email' in section && section.email ? (
              <Text style={s.body}>
                Privacy questions or requests? Email{' '}
                <Text style={s.link} onPress={() => Linking.openURL(`mailto:${section.email}`)}>
                  {section.email}
                </Text>
              </Text>
            ) : (
              <Text style={s.body}>{section.body}</Text>
            )}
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
  link: { color: '#4F46E5', fontWeight: '500' },
})
