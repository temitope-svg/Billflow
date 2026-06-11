import React, { useEffect, useState } from 'react'
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Share, ActivityIndicator, Alert } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { RouteProp, useNavigation } from '@react-navigation/native'
import { CreateStackParams } from '../../navigation/types'
import { getDocumentWithDetails } from '../../services/documents'
import { DocumentType, DocumentWithDetails } from '../../types/database'

type Props = {
  navigation: NativeStackNavigationProp<CreateStackParams, 'DocumentSaved'>
  route: RouteProp<CreateStackParams, 'DocumentSaved'>
}

const ACCENT: Record<DocumentType, string> = {
  estimate: '#4F46E5',
  invoice: '#4F46E5',
  receipt: '#10B981',
}

const formatDate = (iso: string | null) => {
  if (!iso) return ''
  const d = new Date(iso)
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  return `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`
}

const formatAmt = (n: number) => `₦${n.toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`

export default function DocumentSavedScreen({ navigation, route }: Props) {
  const { documentId, documentType } = route.params
  const rootNav = useNavigation()
  const [doc, setDoc] = useState<DocumentWithDetails | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getDocumentWithDetails(documentId).then(({ data }) => {
      if (data) setDoc(data as unknown as DocumentWithDetails)
      setLoading(false)
    })
  }, [documentId])

  const accent = ACCENT[documentType]
  const isReceipt = documentType === 'receipt'

  const shareText = doc
    ? `${doc.document_number} — ${doc.recipient?.name ?? ''} — ${formatAmt(doc.total_amount)}`
    : ''

  const handleShare = async () => {
    try {
      await Share.share({ message: shareText, title: doc?.document_number })
    } catch { /* user cancelled */ }
  }

  const handleWhatsApp = () => handleShare()
  const handleOther = () => handleShare()

  const goHome = () => {
    // Pop all create stack and go to Home tab
    ;(rootNav as any).navigate('Main', { screen: 'HomeTab' })
  }

  const goDocuments = () => {
    ;(rootNav as any).navigate('Main', { screen: 'DocumentsTab' })
  }

  if (loading || !doc) {
    return (
      <SafeAreaView style={s.safe}>
        <ActivityIndicator color="#4F46E5" style={{ flex: 1 }} />
      </SafeAreaView>
    )
  }

  const recipient = doc.recipient
  const subtitle = [
    recipient?.name,
    formatAmt(doc.total_amount),
    doc.due_date ? `Due ${formatDate(doc.due_date)}` : null,
  ].filter(Boolean).join(' · ')

  const savedLabel = isReceipt ? `${doc.document_number} issued` : `${doc.document_number} saved`
  const navTitle = isReceipt ? 'Receipt saved' : 'Invoice saved'

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      {/* Nav */}
      <View style={s.navBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 4 }}>
          <Text style={s.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={s.navTitle}>{navTitle}</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Success */}
        <View style={s.successBox}>
          <View style={[s.successIcon, { backgroundColor: isReceipt ? '#ECFDF5' : '#EEF2FF' }]}>
            <Text style={{ fontSize: 26 }}>✓</Text>
          </View>
          <Text style={s.successTitle}>{savedLabel}</Text>
          <Text style={s.successSub}>{subtitle}</Text>
        </View>

        {/* Mini doc card */}
        <View style={s.miniCard}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <Text style={s.miniDocNum}>{doc.document_number}</Text>
            <View style={[s.statusBadge, { backgroundColor: isReceipt ? '#D1FAE5' : '#FEF3C7' }]}>
              <Text style={[s.statusText, { color: isReceipt ? '#065F46' : '#92400E' }]}>
                {isReceipt ? 'Issued' : 'Sent'}
              </Text>
            </View>
          </View>
          <View style={s.miniLine} />
          <View style={[s.miniLine, { width: '70%' }]} />
          {isReceipt && <View style={[s.miniLine, { width: '90%', backgroundColor: '#A7F3D0', marginTop: 4 }]} />}
        </View>

        {/* Share section */}
        <Text style={s.sectionLabel}>{isReceipt ? 'SHARE RECEIPT' : 'SHARE AS PDF'}</Text>

        <ShareRow
          iconBg={isReceipt ? '#ECFDF5' : '#EEF2FF'}
          icon="⬇"
          iconColor={accent}
          title="Download PDF"
          desc="Save to device"
          onPress={() => Alert.alert('Coming soon', 'PDF export will be available soon')}
        />
        <ShareRow
          iconBg="#F0FDF4"
          icon="💬"
          iconColor="#25D366"
          title="WhatsApp"
          desc="Send directly to client"
          onPress={handleWhatsApp}
        />
        {!isReceipt && (
          <ShareRow
            iconBg="#FEF2F2"
            icon="✉"
            iconColor="#4285F4"
            title="Gmail"
            desc="Email with PDF attached"
            onPress={handleShare}
          />
        )}
        <ShareRow
          iconBg="#F8FAFC"
          icon="↗"
          iconColor="#64748B"
          title="Other apps"
          desc="Telegram, Slack, Drive..."
          onPress={handleOther}
        />
        {!isReceipt && (
          <ShareRow
            iconBg="#F8FAFC"
            icon="🔗"
            iconColor="#64748B"
            title="Copy link"
            desc="Shareable URL · expires 7d"
            onPress={() => Alert.alert('Coming soon', 'Link sharing will be available soon')}
          />
        )}

        {/* Next steps */}
        <Text style={s.sectionLabel}>{isReceipt ? "YOU'RE DONE" : 'NEXT STEP'}</Text>

        {isReceipt ? (
          <View style={s.nextRow}>
            <TouchableOpacity style={[s.nextBtn, { flex: 2 }]} onPress={goHome}>
              <Text style={s.nextIcon}>🏠</Text>
              <Text style={s.nextLabel}>Back to home</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[s.nextBtn, { flex: 2 }]} onPress={goDocuments}>
              <Text style={s.nextIcon}>📂</Text>
              <Text style={[s.nextLabel, { color: '#4F46E5' }]}>All documents</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={s.nextRow}>
            <TouchableOpacity
              style={s.nextBtn}
              onPress={() => navigation.navigate('MarkPaidConfirm', { documentId })}
            >
              <Text style={s.nextIcon}>✅</Text>
              <Text style={[s.nextLabel, { color: '#10B981' }]}>Mark paid</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.nextBtn} onPress={() => navigation.goBack()}>
              <Text style={s.nextIcon}>✎</Text>
              <Text style={[s.nextLabel, { color: '#4F46E5' }]}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.nextBtn} onPress={goHome}>
              <Text style={s.nextIcon}>🏠</Text>
              <Text style={s.nextLabel}>Home</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  )
}

function ShareRow({ iconBg, icon, iconColor, title, desc, onPress }: {
  iconBg: string; icon: string; iconColor: string; title: string; desc: string; onPress: () => void
}) {
  return (
    <TouchableOpacity style={s.shareRow} onPress={onPress} activeOpacity={0.7}>
      <View style={[s.shareIcon, { backgroundColor: iconBg }]}>
        <Text style={{ fontSize: 18, color: iconColor }}>{icon}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.shareTitle}>{title}</Text>
        <Text style={s.shareDesc}>{desc}</Text>
      </View>
      <Text style={{ color: '#CBD5E1', fontSize: 18 }}>›</Text>
    </TouchableOpacity>
  )
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F8FAFC' },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backArrow: { fontSize: 22, color: '#64748B' },
  navTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  scroll: { padding: 16, gap: 0 },
  successBox: { alignItems: 'center', paddingVertical: 16, gap: 6 },
  successIcon: { width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  successTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  successSub: { fontSize: 12, color: '#64748B', textAlign: 'center' },
  miniCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    marginBottom: 20,
  },
  miniDocNum: { fontSize: 11, fontWeight: '600', color: '#0F172A' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  statusText: { fontSize: 10, fontWeight: '600' },
  miniLine: { height: 4, borderRadius: 2, backgroundColor: '#E2E8F0', width: '100%', marginTop: 4 },
  sectionLabel: { fontSize: 10, fontWeight: '700', color: '#94A3B8', letterSpacing: 0.6, marginBottom: 10, marginTop: 4 },
  shareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 8,
  },
  shareIcon: { width: 42, height: 42, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  shareTitle: { fontSize: 13, fontWeight: '600', color: '#0F172A', marginBottom: 1 },
  shareDesc: { fontSize: 11, color: '#64748B' },
  nextRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  nextBtn: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 12,
    alignItems: 'center',
    gap: 4,
  },
  nextIcon: { fontSize: 18 },
  nextLabel: { fontSize: 11, fontWeight: '600', color: '#64748B' },
})
