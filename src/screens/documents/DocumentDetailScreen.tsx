import React, { useEffect, useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Share,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { RouteProp, useNavigation } from '@react-navigation/native'
import { DocumentsStackParams } from '../../navigation/types'
import { getDocumentWithDetails, deleteDocument } from '../../services/documents'
import { DocumentType, DocumentWithDetails } from '../../types/database'

type Props = {
  navigation: NativeStackNavigationProp<DocumentsStackParams, 'DocumentDetail'>
  route: RouteProp<DocumentsStackParams, 'DocumentDetail'>
}

const TYPE_ACCENT: Record<DocumentType, string> = {
  estimate: '#F59E0B',
  invoice:  '#4F46E5',
  receipt:  '#10B981',
}

const TYPE_FAINT: Record<DocumentType, string> = {
  estimate: '#FFFBEB',
  invoice:  '#EEF2FF',
  receipt:  '#ECFDF5',
}

const STATUS_CONFIG: Record<string, { bg: string; text: string; label: string }> = {
  draft:     { bg: '#F1F5F9', text: '#64748B', label: 'Draft' },
  sent:      { bg: '#EEF2FF', text: '#4F46E5', label: 'Sent' },
  paid:      { bg: '#D1FAE5', text: '#065F46', label: 'Paid' },
  overdue:   { bg: '#FEE2E2', text: '#991B1B', label: 'Overdue' },
  cancelled: { bg: '#F1F5F9', text: '#94A3B8', label: 'Cancelled' },
  accepted:  { bg: '#D1FAE5', text: '#065F46', label: 'Accepted' },
  expired:   { bg: '#FEF3C7', text: '#92400E', label: 'Expired' },
  issued:    { bg: '#D1FAE5', text: '#065F46', label: 'Issued' },
}

const formatDate = (iso: string | null) => {
  if (!iso) return '—'
  const d = new Date(iso)
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  return `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`
}

const formatAmt = (n: number) =>
  `₦${n.toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`

export default function DocumentDetailScreen({ navigation, route }: Props) {
  const { documentId } = route.params
  const rootNav = useNavigation()
  const [doc, setDoc] = useState<DocumentWithDetails | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getDocumentWithDetails(documentId).then(({ data }) => {
      if (data) setDoc(data as unknown as DocumentWithDetails)
      setLoading(false)
    })
  }, [documentId])

  if (loading || !doc) {
    return (
      <SafeAreaView style={s.safe}>
        <View style={s.navBar}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 4 }}>
            <Text style={s.backArrow}>←</Text>
          </TouchableOpacity>
        </View>
        <ActivityIndicator color="#4F46E5" style={{ flex: 1 }} />
      </SafeAreaView>
    )
  }

  const accent = TYPE_ACCENT[doc.document_type]
  const faint  = TYPE_FAINT[doc.document_type]
  const sc     = STATUS_CONFIG[doc.status] ?? STATUS_CONFIG.draft
  const sender    = doc.sender
  const recipient = doc.recipient
  const items     = doc.line_items ?? []
  const bank      = doc.bank_details

  const typeLabel = doc.document_type.charAt(0).toUpperCase() + doc.document_type.slice(1)

  const shareText = `${doc.document_number} — ${recipient?.name ?? ''} — ${formatAmt(doc.total_amount)}`

  const handleShare = async () => {
    try {
      await Share.share({ message: shareText, title: doc.document_number })
    } catch { /* user cancelled */ }
  }

  const handleDelete = () => {
    Alert.alert(
      'Delete document',
      `Are you sure you want to delete ${doc.document_number}? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteDocument(documentId)
            navigation.goBack()
          },
        },
      ],
    )
  }

  const navigateToCreate = (docType: DocumentType, pId?: string) => {
    ;(rootNav as any).navigate('CreateFlow', {
      screen: 'TemplatePicker',
      params: { documentType: docType, parentId: pId },
    })
  }

  const canMarkPaid = doc.document_type === 'invoice' && doc.status !== 'paid'
  const canConvertToInvoice = doc.document_type === 'estimate' && doc.status !== 'cancelled'
  const canIssueReceipt = doc.document_type === 'invoice' && doc.status === 'paid' && !doc.parent_id

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      {/* Nav bar */}
      <View style={s.navBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 4 }}>
          <Text style={s.backArrow}>←</Text>
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.navTitle}>{typeLabel}</Text>
          <Text style={s.navSub}>{doc.document_number}</Text>
        </View>
        <TouchableOpacity onPress={handleShare} style={s.navAction}>
          <Text style={{ fontSize: 16 }}>↗</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={handleDelete} style={s.navAction}>
          <Text style={{ fontSize: 16 }}>🗑</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Status header */}
        <View style={[s.statusCard, { backgroundColor: faint, borderColor: accent + '33' }]}>
          <View style={{ flex: 1 }}>
            <Text style={[s.docNumLarge, { color: accent }]}>{doc.document_number}</Text>
            <Text style={s.recipientText}>{recipient?.name ?? '—'}</Text>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 6 }}>
            <View style={[s.badge, { backgroundColor: sc.bg }]}>
              <Text style={[s.badgeText, { color: sc.text }]}>{sc.label}</Text>
            </View>
            <Text style={[s.totalText, { color: accent }]}>{formatAmt(doc.total_amount)}</Text>
          </View>
        </View>

        {/* Details card */}
        <View style={s.card}>
          <Text style={s.cardTitle}>Details</Text>

          <DetailRow label="Issue date" value={formatDate(doc.issue_date)} />
          {doc.due_date && (
            <DetailRow
              label={doc.document_type === 'estimate' ? 'Valid until' : 'Due date'}
              value={formatDate(doc.due_date ?? doc.valid_until)}
            />
          )}
          {doc.paid_date && <DetailRow label="Paid on" value={formatDate(doc.paid_date)} />}
          {doc.payment_method && <DetailRow label="Payment method" value={doc.payment_method} />}
          {doc.payment_reference && <DetailRow label="Reference" value={doc.payment_reference} />}
          <DetailRow label="Currency" value={doc.currency ?? 'NGN'} />

          {recipient && (
            <>
              <View style={s.divider} />
              <Text style={s.subTitle}>Client</Text>
              <DetailRow label="Name" value={recipient.name} />
              {recipient.email && <DetailRow label="Email" value={recipient.email} />}
              {(recipient as any).phone && <DetailRow label="Phone" value={(recipient as any).phone} />}
              {(recipient as any).address && <DetailRow label="Address" value={(recipient as any).address} />}
            </>
          )}

          {sender && (
            <>
              <View style={s.divider} />
              <Text style={s.subTitle}>From</Text>
              <DetailRow label="Business" value={sender.business_name ?? '—'} />
              {sender.email && <DetailRow label="Email" value={sender.email} />}
              {sender.address && <DetailRow label="Address" value={sender.address} />}
            </>
          )}
        </View>

        {/* Line items card */}
        <View style={s.card}>
          <Text style={s.cardTitle}>Items</Text>
          {items.length === 0 ? (
            <Text style={s.dimText}>No items</Text>
          ) : (
            items.map((li, idx) => (
              <View key={li.id ?? idx}>
                {idx > 0 && <View style={s.divider} />}
                <View style={s.itemRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.itemDesc}>{li.description}</Text>
                    <Text style={s.dimText}>
                      {li.quantity} {li.unit ? `${li.unit} ` : ''}× {formatAmt(li.unit_price ?? 0)}
                    </Text>
                  </View>
                  <Text style={s.itemTotal}>{formatAmt(li.total_price)}</Text>
                </View>
              </View>
            ))
          )}

          <View style={[s.divider, { marginTop: 8 }]} />
          <TotalRow label="Subtotal" value={formatAmt(doc.subtotal)} />
          {!!doc.vat_amount && (
            <TotalRow label={`VAT (${doc.vat_rate ?? 0}%)`} value={formatAmt(doc.vat_amount)} />
          )}
          {!!doc.discount_amount && (
            <TotalRow label="Discount" value={`-${formatAmt(doc.discount_amount)}`} />
          )}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
            <Text style={s.totalLabel}>Total</Text>
            <Text style={[s.totalLabel, { color: accent }]}>{formatAmt(doc.total_amount)}</Text>
          </View>
        </View>

        {/* Bank details */}
        {bank && (
          <View style={s.card}>
            <Text style={s.cardTitle}>Bank details</Text>
            <DetailRow label="Bank" value={bank.bank_name} />
            <DetailRow label="Account name" value={bank.account_name} />
            <DetailRow label="Account number" value={bank.account_number} />
          </View>
        )}

        {/* Notes */}
        {doc.notes && (
          <View style={s.card}>
            <Text style={s.cardTitle}>Notes</Text>
            <Text style={s.notesText}>{doc.notes}</Text>
          </View>
        )}

        {/* Actions */}
        <View style={s.actionsCard}>
          <TouchableOpacity style={s.actionRow} onPress={handleShare}>
            <View style={[s.actionIcon, { backgroundColor: '#EEF2FF' }]}>
              <Text style={{ fontSize: 16 }}>↗</Text>
            </View>
            <Text style={s.actionLabel}>Share document</Text>
            <Text style={s.chevron}>›</Text>
          </TouchableOpacity>

          {canMarkPaid && (
            <>
              <View style={s.divider} />
              <TouchableOpacity
                style={s.actionRow}
                onPress={() => (rootNav as any).navigate('CreateFlow', {
                  screen: 'MarkPaidConfirm',
                  params: { documentId },
                })}
              >
                <View style={[s.actionIcon, { backgroundColor: '#D1FAE5' }]}>
                  <Text style={{ fontSize: 16 }}>✅</Text>
                </View>
                <Text style={[s.actionLabel, { color: '#065F46' }]}>Mark as paid</Text>
                <Text style={s.chevron}>›</Text>
              </TouchableOpacity>
            </>
          )}

          {canConvertToInvoice && (
            <>
              <View style={s.divider} />
              <TouchableOpacity
                style={s.actionRow}
                onPress={() => navigateToCreate('invoice', documentId)}
              >
                <View style={[s.actionIcon, { backgroundColor: '#EEF2FF' }]}>
                  <Text style={{ fontSize: 16 }}>🧾</Text>
                </View>
                <Text style={[s.actionLabel, { color: '#4F46E5' }]}>Convert to invoice</Text>
                <Text style={s.chevron}>›</Text>
              </TouchableOpacity>
            </>
          )}

          {canIssueReceipt && (
            <>
              <View style={s.divider} />
              <TouchableOpacity
                style={s.actionRow}
                onPress={() => navigateToCreate('receipt', documentId)}
              >
                <View style={[s.actionIcon, { backgroundColor: '#D1FAE5' }]}>
                  <Text style={{ fontSize: 16 }}>✅</Text>
                </View>
                <Text style={[s.actionLabel, { color: '#10B981' }]}>Issue receipt</Text>
                <Text style={s.chevron}>›</Text>
              </TouchableOpacity>
            </>
          )}

          <View style={s.divider} />
          <TouchableOpacity style={s.actionRow} onPress={handleDelete}>
            <View style={[s.actionIcon, { backgroundColor: '#FEE2E2' }]}>
              <Text style={{ fontSize: 16 }}>🗑</Text>
            </View>
            <Text style={[s.actionLabel, { color: '#DC2626' }]}>Delete document</Text>
            <Text style={s.chevron}>›</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  )
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.detailRow}>
      <Text style={s.detailLabel}>{label}</Text>
      <Text style={s.detailValue} numberOfLines={2}>{value}</Text>
    </View>
  )
}

function TotalRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
      <Text style={s.dimText}>{label}</Text>
      <Text style={s.dimValue}>{value}</Text>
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
  navAction: { padding: 6 },
  scroll: { padding: 16, gap: 12 },
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
  },
  docNumLarge: { fontSize: 16, fontWeight: '700', marginBottom: 2 },
  recipientText: { fontSize: 13, color: '#475569' },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  badgeText: { fontSize: 11, fontWeight: '600' },
  totalText: { fontSize: 18, fontWeight: '700' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    gap: 6,
  },
  cardTitle: { fontSize: 12, fontWeight: '700', color: '#94A3B8', letterSpacing: 0.5, marginBottom: 4 },
  subTitle: { fontSize: 11, fontWeight: '600', color: '#64748B', marginTop: 2 },
  divider: { height: 1, backgroundColor: '#F1F5F9', marginVertical: 6 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  detailLabel: { fontSize: 12, color: '#94A3B8', flex: 1 },
  detailValue: { fontSize: 12, color: '#0F172A', fontWeight: '500', flex: 2, textAlign: 'right' },
  itemRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  itemDesc: { fontSize: 13, fontWeight: '500', color: '#0F172A', marginBottom: 2 },
  itemTotal: { fontSize: 13, fontWeight: '600', color: '#0F172A' },
  dimText: { fontSize: 12, color: '#94A3B8' },
  dimValue: { fontSize: 12, color: '#64748B' },
  totalLabel: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
  notesText: { fontSize: 13, color: '#475569', lineHeight: 20 },
  actionsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  actionIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: { flex: 1, fontSize: 14, fontWeight: '500', color: '#0F172A' },
  chevron: { fontSize: 18, color: '#CBD5E1' },
})
