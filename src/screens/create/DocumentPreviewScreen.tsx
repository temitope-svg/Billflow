import React, { useEffect, useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Switch,
  Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { RouteProp } from '@react-navigation/native'
import { CreateStackParams } from '../../navigation/types'
import { getDocumentWithDetails, updateDocument } from '../../services/documents'
import { DocumentType, DocumentWithDetails } from '../../types/database'

type Props = {
  navigation: NativeStackNavigationProp<CreateStackParams, 'DocumentPreview'>
  route: RouteProp<CreateStackParams, 'DocumentPreview'>
}

const TYPE_COLOR: Record<DocumentType, string> = {
  estimate: '#F59E0B',
  invoice:  '#4F46E5',
  receipt:  '#10B981',
}

const TYPE_FAINT: Record<DocumentType, string> = {
  estimate: '#FFFBEB',
  invoice:  '#EEF2FF',
  receipt:  '#ECFDF5',
}

const TYPE_LABEL: Record<DocumentType, string> = {
  estimate: 'ESTIMATE',
  invoice:  'INVOICE',
  receipt:  'RECEIPT PAYMENT',
}

const formatDate = (iso: string | null) => {
  if (!iso) return '—'
  const d = new Date(iso)
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  return `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`
}

const formatAmt = (n: number) =>
  `₦${n.toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`

export default function DocumentPreviewScreen({ navigation, route }: Props) {
  const { documentId } = route.params
  const [doc, setDoc] = useState<DocumentWithDetails | null>(null)
  const [loading, setLoading] = useState(true)
  const [sigOn, setSigOn] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    getDocumentWithDetails(documentId).then(({ data }) => {
      if (data) {
        setDoc(data as unknown as DocumentWithDetails)
        setSigOn((data as any).use_signature ?? false)
      }
      setLoading(false)
    })
  }, [documentId])

  const handleSigToggle = async (value: boolean) => {
    setSigOn(value)
    await updateDocument(documentId, { use_signature: value })
  }

  const handleSaveAndContinue = async () => {
    if (!doc) return
    setSaving(true)
    const { error } = await updateDocument(documentId, { status: 'sent' })
    setSaving(false)
    if (error) { Alert.alert('Error', error.message); return }
    navigation.navigate('DocumentSaved', { documentId, documentType: doc.document_type })
  }

  if (loading || !doc) {
    return (
      <SafeAreaView style={s.safe}>
        <ActivityIndicator color="#4F46E5" style={{ flex: 1 }} />
      </SafeAreaView>
    )
  }

  const accent = TYPE_COLOR[doc.document_type]
  const faint = TYPE_FAINT[doc.document_type]
  const typeLabel = TYPE_LABEL[doc.document_type]
  const sender = doc.sender
  const recipient = doc.recipient
  const items = doc.line_items ?? []
  const bank = doc.bank_details

  const subtitleText = `${doc.document_number} · ${recipient?.name ?? '—'}`

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      {/* Nav bar */}
      <View style={s.navBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 4 }}>
          <Text style={s.backArrow}>←</Text>
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.navTitle}>Preview</Text>
          <Text style={s.navSub} numberOfLines={1}>{subtitleText}</Text>
        </View>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={[s.editLink, { color: accent }]}>Edit ✎</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={{ flex: 1, backgroundColor: '#F8FAFC' }} contentContainerStyle={{ padding: 12 }} showsVerticalScrollIndicator={false}>
        {/* Document card */}
        <View style={s.docCard}>
          {/* Header */}
          {doc.document_type === 'receipt' ? (
            <View style={[s.receiptHeader, { backgroundColor: faint }]}>
              <View style={[s.receiptCheck, { backgroundColor: accent }]}>
                <Text style={{ color: '#fff', fontSize: 14 }}>✓</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[s.receiptHeaderTitle, { color: accent === '#10B981' ? '#065F46' : accent }]}>Payment received</Text>
                <Text style={s.docNum}>{doc.document_number}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[s.totalBig, { color: accent }]}>{formatAmt(doc.total_amount)}</Text>
                <Text style={s.dimText}>{formatDate(doc.issue_date)}</Text>
              </View>
            </View>
          ) : (
            <View style={s.docHeader}>
              <View>
                <View style={[s.logoSquare, { backgroundColor: accent }]} />
                <Text style={s.senderName}>{sender?.business_name ?? 'Your Business'}</Text>
                <Text style={s.dimText}>{sender?.address ?? ''}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[s.typeLabel, { color: accent }]}>{typeLabel}</Text>
                <Text style={s.docNum}>{doc.document_number}</Text>
                <Text style={s.dimText}>{formatDate(doc.issue_date)}</Text>
              </View>
            </View>
          )}

          <View style={s.cardDivider} />

          {/* Bill to / From-To */}
          {doc.document_type === 'receipt' ? (
            <View style={s.billRow}>
              <View>
                <Text style={s.dimLabel}>From</Text>
                <Text style={s.clientName}>{sender?.business_name ?? '—'}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={s.dimLabel}>To</Text>
                <Text style={s.clientName}>{recipient?.name ?? '—'}</Text>
              </View>
            </View>
          ) : (
            <View style={s.billRow}>
              <View style={{ flex: 1 }}>
                <Text style={s.dimLabel}>Bill to</Text>
                <Text style={s.clientName}>{recipient?.name ?? '—'}</Text>
                <Text style={s.dimText}>{recipient?.email ?? ''}</Text>
              </View>
              {doc.due_date && (
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={s.dimLabel}>{doc.document_type === 'estimate' ? 'Valid until' : 'Due date'}</Text>
                  <Text style={s.clientName}>{formatDate(doc.due_date ?? doc.valid_until)}</Text>
                </View>
              )}
            </View>
          )}

          <View style={s.cardDivider} />

          {/* Line items */}
          <View style={s.itemsHeader}>
            <Text style={[s.itemCol, { flex: 1 }]}>Item</Text>
            <Text style={s.itemCol}>Qty</Text>
            <Text style={[s.itemCol, { textAlign: 'right', minWidth: 60 }]}>Total</Text>
          </View>
          {items.map(li => (
            <View key={li.id} style={s.itemRow}>
              <Text style={[s.itemCell, { flex: 1 }]} numberOfLines={1}>{li.description}</Text>
              <Text style={s.itemCell}>{li.quantity}{li.unit ? ` ${li.unit}` : ''}</Text>
              <Text style={[s.itemCell, { textAlign: 'right', minWidth: 60 }]}>{formatAmt(li.total_price)}</Text>
            </View>
          ))}

          <View style={s.cardDivider} />

          {/* Totals */}
          <View style={s.totalsBlock}>
            <TotalRow label="Subtotal" value={formatAmt(doc.subtotal)} />
            {doc.vat_amount ? <TotalRow label={`VAT (${doc.vat_rate ?? 0}%)`} value={formatAmt(doc.vat_amount)} /> : null}
            {doc.discount_amount ? <TotalRow label="Discount" value={`-${formatAmt(doc.discount_amount)}`} /> : null}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
              <Text style={s.totalLabel}>{doc.document_type === 'receipt' ? 'Total paid' : 'Total'}</Text>
              <Text style={[s.totalLabel, { color: accent }]}>{formatAmt(doc.total_amount)}</Text>
            </View>
          </View>

          {/* Payment method (receipt) */}
          {doc.document_type === 'receipt' && doc.payment_method && (
            <>
              <View style={s.cardDivider} />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={[s.methodTag, { backgroundColor: faint }]}>
                  <Text style={[s.methodTagText, { color: accent === '#10B981' ? '#065F46' : accent }]}>{doc.payment_method}</Text>
                </View>
                {doc.payment_reference && <Text style={s.dimText}>Ref: {doc.payment_reference}</Text>}
              </View>
            </>
          )}

          {/* Bank details (invoice) */}
          {bank && (
            <>
              <View style={s.cardDivider} />
              <Text style={s.dimLabel}>Bank details</Text>
              <Text style={s.clientName}>{bank.bank_name} · {bank.account_name}</Text>
              <Text style={s.dimText}>{bank.account_number}</Text>
            </>
          )}

          {/* Signature block */}
          {sigOn && (
            <>
              <View style={s.cardDivider} />
              <View style={s.sigBlock}>
                <Text style={s.dimLabel}>Authorised signature</Text>
                <Text style={[s.sigCursive, { color: accent }]}>
                  {sender?.business_name?.split(' ')[0] ?? 'Signature'}
                </Text>
                <View style={s.sigLine} />
                <Text style={s.dimLabel}>Client signature</Text>
                <View style={s.sigBlank} />
                <View style={s.sigLine} />
              </View>
            </>
          )}
        </View>

        {/* Notes */}
        {doc.notes && (
          <View style={s.notesBox}>
            <Text style={s.dimText}>{doc.notes}</Text>
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Toolbar */}
      <View style={s.toolbar}>
        <View style={s.toolItem}>
          <Text style={s.toolLabel}>Signature</Text>
          <Switch
            value={sigOn}
            onValueChange={handleSigToggle}
            trackColor={{ false: '#E2E8F0', true: accent }}
            thumbColor="#FFFFFF"
            style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }}
          />
          <Text style={[s.toolLabel, { color: sigOn ? accent : '#94A3B8' }]}>{sigOn ? 'On' : 'Off'}</Text>
        </View>
        <View style={s.toolDivider} />
        <TouchableOpacity style={s.toolItem} onPress={() => navigation.goBack()}>
          <Text style={s.toolLabel}>Template</Text>
        </TouchableOpacity>
      </View>

      {/* CTA */}
      <View style={s.cta}>
        <TouchableOpacity style={[s.ctaBtn, saving && { opacity: 0.6 }]} onPress={handleSaveAndContinue} disabled={saving}>
          {saving
            ? <ActivityIndicator color="#fff" />
            : <Text style={s.ctaBtnText}>Save & continue</Text>}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  )
}

function TotalRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 2 }}>
      <Text style={s.dimLabel}>{label}</Text>
      <Text style={s.bodyText}>{value}</Text>
    </View>
  )
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F8FAFC' },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 10,
  },
  backArrow: { fontSize: 22, color: '#64748B' },
  navTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  navSub: { fontSize: 11, color: '#64748B' },
  editLink: { fontSize: 13, fontWeight: '600' },
  docCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    gap: 6,
  },
  docHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  logoSquare: { width: 22, height: 22, borderRadius: 5, marginBottom: 4 },
  senderName: { fontSize: 11, fontWeight: '600', color: '#0F172A' },
  typeLabel: { fontSize: 11, fontWeight: '700' },
  docNum: { fontSize: 9, color: '#64748B', marginTop: 1 },
  dimText: { fontSize: 9, color: '#64748B' },
  dimLabel: { fontSize: 9, color: '#64748B', marginBottom: 2 },
  clientName: { fontSize: 11, fontWeight: '600', color: '#0F172A' },
  receiptHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 8 },
  receiptCheck: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  receiptHeaderTitle: { fontSize: 11, fontWeight: '700' },
  totalBig: { fontSize: 13, fontWeight: '700' },
  billRow: { flexDirection: 'row', justifyContent: 'space-between' },
  cardDivider: { height: 1, backgroundColor: '#E2E8F0', marginVertical: 6 },
  itemsHeader: { flexDirection: 'row', gap: 6, marginBottom: 4 },
  itemRow: { flexDirection: 'row', gap: 6, marginBottom: 3 },
  itemCol: { fontSize: 9, color: '#64748B', fontWeight: '600' },
  itemCell: { fontSize: 10, color: '#0F172A' },
  totalsBlock: { gap: 2 },
  totalLabel: { fontSize: 12, fontWeight: '700', color: '#0F172A' },
  bodyText: { fontSize: 11, color: '#0F172A' },
  methodTag: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20 },
  methodTagText: { fontSize: 10, fontWeight: '600' },
  sigBlock: { gap: 4 },
  sigCursive: { fontSize: 18, fontStyle: 'italic', fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif' },
  sigLine: { height: 1, backgroundColor: '#E2E8F0', marginVertical: 4 },
  sigBlank: { height: 18 },
  notesBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    marginTop: 10,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 16,
  },
  toolItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  toolDivider: { width: 1, height: 24, backgroundColor: '#E2E8F0' },
  toolLabel: { fontSize: 11, color: '#64748B', fontWeight: '500' },
  cta: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  ctaBtn: {
    backgroundColor: '#4F46E5',
    borderRadius: 12,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaBtnText: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
})

