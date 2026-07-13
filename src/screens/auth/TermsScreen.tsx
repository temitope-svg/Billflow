import React from 'react'
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Linking } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { ChevronLeft } from 'lucide-react-native'

type Navigation = { goBack: () => void }

const SECTIONS = [
  {
    title: '1. Acceptance of Terms',
    body:
      'By creating a Billflow account or using the Billflow app, you agree to these Terms of Service ("Terms"). Billflow is a mobile app for creating and managing business documents such as estimates, invoices, and receipts. If you do not agree to these Terms, do not use the app.\n\nThese Terms form a binding agreement between you and TemiForge Studio ("Billflow," "we," "our," "us").',
  },
  {
    title: '2. Eligibility',
    body:
      'You must be at least 18 years old, or the age of legal majority in your jurisdiction, to create a Billflow account. By using the app, you confirm that you meet this requirement and that you have the authority to act on behalf of any business you represent within the app.',
  },
  {
    title: '3. Your Account',
    body:
      'You are responsible for keeping your login credentials secure and for all activity that occurs under your account. You agree to provide accurate business and contact information when using the app, and to keep that information up to date. Notify us immediately at support@billflow.app if you suspect unauthorized access to your account.',
  },
  {
    title: '4. Your Content',
    body:
      'You retain ownership of the documents, client data, and business information you store in Billflow ("Your Content"). You grant us a limited, non-exclusive license to host, process, store, and display Your Content solely as needed to operate and provide the app\'s features to you.\n\nYou are solely responsible for Your Content, including its accuracy and your right to collect and store any client or third-party information within it. As set out in our Privacy Policy, you act as the data controller for any client records you enter into the app.',
  },
  {
    title: '5. Acceptable Use',
    body:
      'You agree not to use Billflow to:\n\n• Violate any applicable law or regulation\n• Create or send fraudulent, deceptive, or misleading invoices or estimates\n• Upload content that infringes the intellectual property, privacy, or other rights of any third party\n• Attempt to gain unauthorized access to the app, other accounts, or our systems\n• Interfere with or disrupt the app\'s operation, including through malware, scraping, or excessive automated requests\n\nWe may investigate and suspend or terminate accounts that violate this section, with or without notice, depending on severity.',
  },
  {
    title: '6. Public Document Sharing',
    body:
      'Billflow allows you to share documents via a public link. You are responsible for controlling who receives these links, as anyone with the link can view the shared document. We are not responsible for content you choose to share publicly through this feature.',
  },
  {
    title: '7. Service Availability & Changes',
    body:
      'We aim to keep Billflow reliable but do not guarantee uninterrupted, error-free, or continuous access. Features may be added, changed, or removed as the product evolves. We are not liable for any loss resulting from downtime, maintenance, or discontinued features, though we will make reasonable efforts to notify you of significant changes.',
  },
  {
    title: '8. Fees & Payment',
    body:
      'If you subscribe to a paid plan, you agree to pay the applicable fees as described at checkout. Fees are billed monthly or annually and are non-refundable except as required by law. We may change pricing with advance notice.',
  },
  {
    title: '9. Intellectual Property',
    body:
      'Billflow, including its design, branding, and underlying software, is owned by TemiForge Studio and protected by intellectual property laws. These Terms do not grant you any rights to our trademarks, logos, or app code beyond what\'s needed to use the app as intended.',
  },
  {
    title: '10. Disclaimer of Warranties',
    body:
      'Billflow is provided "as is" and "as available," without warranties of any kind, express or implied. We do not warrant that the app will be error-free, secure, or fit for a particular purpose, including compliance with tax, accounting, or invoicing regulations in your jurisdiction. You are responsible for verifying that documents generated through Billflow meet your local legal and regulatory requirements.',
  },
  {
    title: '11. Limitation of Liability',
    body:
      'To the maximum extent permitted by law, TemiForge Studio and Billflow will not be liable for any indirect, incidental, special, or consequential damages, including loss of revenue, data, or business opportunities, arising from your use of the app. Our total liability for any claim relating to Billflow will not exceed the amount you paid us, if any, in the 12 months preceding the claim.',
  },
  {
    title: '12. Termination',
    body:
      'You may delete your account at any time from Account Settings. We may suspend or terminate your access if you violate these Terms, misuse the service, or if required by law. Upon termination, your right to use the app ends, though data deletion is handled per our Privacy Policy.',
  },
  {
    title: '13. Changes to These Terms',
    body:
      'We may update these Terms from time to time. If we make material changes, we will notify you through the app or by email before the changes take effect. Continued use of Billflow after changes take effect constitutes acceptance of the updated Terms.',
  },
  {
    title: '14. Governing Law',
    body:
      'These Terms are governed by the laws of the Federal Republic of Nigeria, without regard to conflict of law principles, unless otherwise required by local law where you reside.',
  },
  {
    title: '15. Contact',
    body: 'Questions about these Terms? Email support@billflow.app',
    email: 'support@billflow.app',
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
            {'email' in section && section.email ? (
              <Text style={s.body}>
                Questions about these Terms? Email{' '}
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
