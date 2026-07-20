import React, { useEffect, useState } from 'react'
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { RouteProp, useNavigation } from '@react-navigation/native'
import { NavigationProp } from '@react-navigation/native'
import {
  ChevronLeft,
  CircleCheckBig,
  Download,
  MessageCircle,
  Mail,
  ArrowUpRight,
  Link2,
  Home,
  FolderOpen,
  SquarePen,
  LucideIcon,
} from 'lucide-react-native'
import { CreateStackParams } from '../../navigation/types'
import { getDocumentWithDetails } from '../../services/documents'
import { symbolFor } from '../../constants/currencies'
import { DocumentType, DocumentWithDetails } from '../../types/database'
import Loader from '../../components/Loader'
import { useDocumentPdf } from '../../hooks/useDocumentPdf'
import { useDateFormat } from '../../hooks/useDateFormat'
import { navigateToMainTab } from '../../navigation/navigationHelpers'
import { RootStackParams } from '../../navigation/types'

type Props = {
  navigation: NativeStackNavigationProp<CreateStackParams, 'DocumentSaved'>
  route: RouteProp<CreateStackParams, 'DocumentSaved'>
}

const ACCENT: Record<DocumentType, string> = {
  estimate: '#4F46E5',
  invoice: '#4F46E5',
  receipt: '#10B981',
}

const SAVED_TITLE: Record<DocumentType, string> = {
  estimate: 'Estimate saved',
  invoice: 'Invoice saved',
  receipt: 'Receipt saved',
}

const formatAmt = (n: number, currency?: string | null) =>
  `${symbolFor(currency)}${n.toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`

export default function DocumentSavedScreen({ navigation, route }: Props) {
  const { documentId, documentType } = route.params
  const rootNav = useNavigation<NavigationProp<RootStackParams>>()
  const { formatDate } = useDateFormat()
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
  const isInvoice = documentType === 'invoice'
  const onDocUpdated = (updated: DocumentWithDetails) => setDoc(updated)
  const { busyAction, downloadPdf, sharePdf, shareWhatsApp, shareEmail, copyLink } =
    useDocumentPdf(doc, onDocUpdated)

  const goHome = () => navigateToMainTab(rootNav, 'HomeTab')
  const goDocuments = () => navigateToMainTab(rootNav, 'DocumentsTab')

  if (loading || !doc) {
    return (
      <SafeAreaView style={s.safe}>
        <Loader style={{ flex: 1 }} />
      </SafeAreaView>
    )
  }

  const recipient = doc.recipient
  const subtitle = [
    recipient?.name,
    formatAmt(doc.total_amount, doc.currency),
    doc.due_date ? `Due ${formatDate(doc.due_date, '')}` : null,
  ].filter(Boolean).join(' · ')

  const savedLabel = isReceipt ? `${doc.document_number} issued` : `${doc.document_number} saved`
  const navTitle = SAVED_TITLE[documentType]

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      {/* Nav */}
      <View style={s.navBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 4 }}>
          <ChevronLeft size={22} color="#64748B" />
        </TouchableOpacity>
        <Text style={s.navTitle}>{navTitle}</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Success */}
        <View style={s.successBox}>
          <View style={[s.successIcon, { backgroundColor: isReceipt ? '#ECFDF5' : '#EEF2FF' }]}>
            <CircleCheckBig size={26} color={isReceipt ? '#10B981' : '#4F46E5'} />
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
          icon={Download}
          iconColor={accent}
          title="Download PDF"
          desc="Save to device"
          busy={busyAction === 'download'}
          onPress={downloadPdf}
        />
        <ShareRow
          iconBg="#F0FDF4"
          icon={MessageCircle}
          iconColor="#25D366"
          title="WhatsApp"
          desc="Send directly to client"
          busy={busyAction === 'whatsapp'}
          onPress={shareWhatsApp}
        />
        {!isReceipt && (
          <ShareRow
            iconBg="#FEF2F2"
            icon={Mail}
            iconColor="#4285F4"
            title="Gmail"
            desc="Email with PDF attached"
            busy={busyAction === 'email'}
            onPress={shareEmail}
          />
        )}
        <ShareRow
          iconBg="#F8FAFC"
          icon={ArrowUpRight}
          iconColor="#64748B"
          title="Other apps"
          desc="Telegram, Slack, Drive..."
          busy={busyAction === 'share'}
          onPress={sharePdf}
        />
        <ShareRow
          iconBg="#F8FAFC"
          icon={Link2}
          iconColor="#64748B"
          title="Copy link"
          desc={doc.is_public ? 'Website link to view online' : 'Make public & copy website link'}
          busy={busyAction === 'copy'}
          onPress={copyLink}
        />

        {/* Next steps */}
        <Text style={s.sectionLabel}>{isReceipt ? "YOU'RE DONE" : 'NEXT STEP'}</Text>

        {isReceipt ? (
          <View style={s.nextRow}>
            <TouchableOpacity style={[s.nextBtn, { flex: 2 }]} onPress={goHome}>
              <Home size={18} color="#64748B" />
              <Text style={s.nextLabel}>Back to home</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[s.nextBtn, { flex: 2 }]} onPress={goDocuments}>
              <FolderOpen size={18} color="#4F46E5" />
              <Text style={[s.nextLabel, { color: '#4F46E5' }]}>All documents</Text>
            </TouchableOpacity>
          </View>
        ) : isInvoice ? (
          <View style={s.nextRow}>
            <TouchableOpacity
              style={s.nextBtn}
              onPress={() => navigation.navigate('MarkPaidConfirm', { documentId })}
            >
              <CircleCheckBig size={18} color="#10B981" />
              <Text style={[s.nextLabel, { color: '#10B981' }]}>Mark paid</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.nextBtn} onPress={() => navigation.goBack()}>
              <SquarePen size={18} color="#4F46E5" />
              <Text style={[s.nextLabel, { color: '#4F46E5' }]}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.nextBtn} onPress={goHome}>
              <Home size={18} color="#64748B" />
              <Text style={s.nextLabel}>Home</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={s.nextRow}>
            <TouchableOpacity style={[s.nextBtn, { flex: 2 }]} onPress={goHome}>
              <Home size={18} color="#64748B" />
              <Text style={s.nextLabel}>Back to home</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[s.nextBtn, { flex: 2 }]} onPress={() => navigation.goBack()}>
              <SquarePen size={18} color="#4F46E5" />
              <Text style={[s.nextLabel, { color: '#4F46E5' }]}>Edit</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  )
}

function ShareRow({ iconBg, icon: Icon, iconColor, title, desc, onPress, busy }: {
  iconBg: string; icon: LucideIcon; iconColor: string; title: string; desc: string
  onPress: () => void; busy?: boolean
}) {
  return (
    <TouchableOpacity
      style={[s.shareRow, busy && { opacity: 0.6 }]}
      onPress={onPress}
      activeOpacity={0.7}
      disabled={busy}
    >
      <View style={[s.shareIcon, { backgroundColor: iconBg }]}>
        {busy ? (
          <ActivityIndicator size="small" color={iconColor} />
        ) : (
          <Icon size={18} color={iconColor} />
        )}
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
  nextLabel: { fontSize: 11, fontWeight: '600', color: '#64748B' },
})
