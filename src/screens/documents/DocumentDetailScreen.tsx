import React, { useCallback, useEffect, useState } from 'react'
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { RouteProp, useNavigation, NavigationProp } from '@react-navigation/native'
import {
  ChevronLeft,
  Share2,
  Trash2,
  CircleCheckBig,
  FileText,
  SquarePen,
  Eye,
  Globe,
  Lock,
  Ban,
  Copy,
} from 'lucide-react-native'
import Clipboard from '@react-native-clipboard/clipboard'
import { DocumentsStackParams, RootStackParams } from '../../navigation/types'
import {
  getDocumentWithDetails,
  getChildDocument,
  deleteDocument,
  updateDocument,
  setDocumentVisibility,
} from '../../services/documents'
import { symbolFor } from '../../constants/currencies'
import { DocumentType, DocumentWithDetails } from '../../types/database'
import Loader from '../../components/Loader'
import { showAlert } from '../../components/AppAlert'
import { useDocumentPdf } from '../../hooks/useDocumentPdf'
import { getStatusBadge } from '../../utils/documentStatus'
import { formatUnitField } from '../../utils/lineItems'
import { useDateFormat } from '../../hooks/useDateFormat'
import { navigateToCreateFlow } from '../../navigation/navigationHelpers'
import { publicDocumentUrl } from '../../utils/publicSlug'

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

const formatAmt = (n: number, currency?: string | null) =>
  `${symbolFor(currency)}${n.toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`

const receiptIcon = require('../../assets/receipt.jpeg')

export default function DocumentDetailScreen({ navigation, route }: Props) {
  const { documentId } = route.params
  const rootNav = useNavigation<NavigationProp<RootStackParams>>()
  const { formatDate } = useDateFormat()
  const [doc, setDoc] = useState<DocumentWithDetails | null>(null)
  const [childInvoiceId, setChildInvoiceId] = useState<string | null>(null)
  const [childReceiptId, setChildReceiptId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [togglingPublic, setTogglingPublic] = useState(false)
  const onDocUpdated = useCallback((updated: DocumentWithDetails) => setDoc(updated), [])
  const { busy: pdfBusy, sharePdf, copyLink } = useDocumentPdf(doc, onDocUpdated)

  useEffect(() => {
    const load = async () => {
      const { data } = await getDocumentWithDetails(documentId)
      if (!data) {
        setLoading(false)
        return
      }
      const loaded = data as unknown as DocumentWithDetails
      setDoc(loaded)

      if (loaded.document_type === 'estimate') {
        const { data: child } = await getChildDocument(documentId, 'invoice')
        setChildInvoiceId(child?.id ?? null)
      }
      if (loaded.document_type === 'invoice') {
        const { data: child } = await getChildDocument(documentId, 'receipt')
        setChildReceiptId(child?.id ?? null)
      }
      setLoading(false)
    }
    load()
  }, [documentId])

  if (loading || !doc) {
    return (
      <SafeAreaView style={s.safe}>
        <View style={s.navBar}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 4 }}>
            <ChevronLeft size={22} color="#64748B" />
          </TouchableOpacity>
        </View>
        <Loader style={{ flex: 1 }} />
      </SafeAreaView>
    )
  }

  const accent = TYPE_ACCENT[doc.document_type]
  const faint  = TYPE_FAINT[doc.document_type]
  const sc = getStatusBadge(doc)
  const sender    = doc.sender
  const recipient = doc.recipient
  const items     = doc.line_items ?? []
  const bank      = doc.bank_details

  const typeLabel = doc.document_type.charAt(0).toUpperCase() + doc.document_type.slice(1)
  const fmt = (n: number) => formatAmt(n, doc.currency)

  const handleSharePdf = () => sharePdf()

  const handleTogglePublic = async () => {
    if (!doc || togglingPublic) return
    const next = !doc.is_public
    setTogglingPublic(true)
    const { data, error } = await setDocumentVisibility(doc, next)
    setTogglingPublic(false)
    if (error || !data) {
      showAlert('Error', error?.message ?? 'Could not update visibility')
      return
    }
    const updated = data as unknown as DocumentWithDetails
    setDoc({ ...doc, is_public: updated.is_public, public_slug: updated.public_slug })
    showAlert(
      next ? 'Document is public' : 'Document is private',
      next
        ? 'Anyone with the website link can view this document.'
        : 'Only you can view this document now.',
    )
  }

  const handleCopyPublicLink = () => {
    if (!doc?.public_slug) return
    Clipboard.setString(publicDocumentUrl(doc.public_slug))
    showAlert('Link copied', 'Website link copied to clipboard.')
  }

  const handleCancel = () => {
    if (!doc) return
    showAlert(
      'Cancel document?',
      `${doc.document_number} will be marked as cancelled. You can still view it later.`,
      [
        { text: 'Keep', style: 'cancel' },
        {
          text: 'Cancel document',
          style: 'destructive',
          onPress: async () => {
            const { data, error } = await updateDocument(doc.id, { status: 'cancelled' })
            if (error) {
              showAlert('Could not cancel document', error.message)
              return
            }
            if (data) {
              setDoc({ ...doc, status: 'cancelled' })
              showAlert('Document cancelled', `${doc.document_number} is now cancelled.`)
            }
          },
        },
      ],
    )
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
    navigateToCreateFlow(rootNav, 'TemplatePicker', { documentType: docType, parentId: pId })
  }

  const handleEdit = () => {
    if (!doc.template_id) {
      Alert.alert('No template', 'This document has no template assigned, so it can\'t be edited.')
      return
    }
    navigateToCreateFlow(rootNav, 'DocumentDetails', {
      templateId: doc.template_id,
      documentType: doc.document_type,
      editDocumentId: doc.id,
    })
  }

  const canMarkPaid = doc.document_type === 'invoice' && doc.status !== 'paid'
  const canViewInvoice = doc.document_type === 'estimate' && !!childInvoiceId
  const canConvertToInvoice = doc.document_type === 'estimate' && !childInvoiceId && doc.status !== 'cancelled'
  const canViewReceipt = doc.document_type === 'invoice' && doc.status === 'paid' && !!childReceiptId
  const canIssueReceipt = doc.document_type === 'invoice' && doc.status === 'paid' && !childReceiptId
  const canCancel =
    doc.status !== 'cancelled' &&
    doc.status !== 'paid' &&
    doc.document_type !== 'receipt'

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      {/* Nav bar */}
      <View style={s.navBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 4 }}>
          <ChevronLeft size={22} color="#64748B" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.navTitle}>{typeLabel}</Text>
          <Text style={s.navSub}>{doc.document_number}</Text>
        </View>
        <TouchableOpacity onPress={handleEdit} style={s.navAction}>
          <SquarePen size={16} color="#64748B" />
        </TouchableOpacity>
        <TouchableOpacity onPress={handleSharePdf} style={s.navAction} disabled={pdfBusy}>
          {pdfBusy ? (
            <ActivityIndicator size="small" color="#64748B" />
          ) : (
            <Share2 size={16} color="#64748B" />
          )}
        </TouchableOpacity>
        <TouchableOpacity onPress={handleDelete} style={s.navAction}>
          <Trash2 size={16} color="#64748B" />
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
            <View style={[s.visibilityBadge, { backgroundColor: doc.is_public ? '#D1FAE5' : '#F1F5F9' }]}>
              {doc.is_public
                ? <Globe size={10} color="#065F46" />
                : <Lock size={10} color="#64748B" />}
              <Text style={[s.visibilityText, { color: doc.is_public ? '#065F46' : '#64748B' }]}>
                {doc.is_public ? 'Public' : 'Private'}
              </Text>
            </View>
            <Text style={[s.totalText, { color: accent }]}>{fmt(doc.total_amount)}</Text>
          </View>
        </View>

        {doc.is_public && doc.public_slug ? (
          <View style={s.publicLinkCard}>
            <Text style={s.publicLinkLabel}>Public link</Text>
            <Text style={s.publicLinkUrl} numberOfLines={1}>
              {publicDocumentUrl(doc.public_slug)}
            </Text>
            <TouchableOpacity style={s.copyLinkBtn} onPress={handleCopyPublicLink}>
              <Copy size={14} color="#065F46" />
              <Text style={s.copyLinkText}>Copy</Text>
            </TouchableOpacity>
          </View>
        ) : null}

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
              {(recipient.tax_id) && <DetailRow label="Tax ID" value={recipient.tax_id} />}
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
                      {formatUnitField(li.unit, li.quantity) || '—'} × {fmt(li.unit_price ?? 0)}
                    </Text>
                  </View>
                  <Text style={s.itemTotal}>{fmt(li.total_price)}</Text>
                </View>
              </View>
            ))
          )}

          <View style={[s.divider, { marginTop: 8 }]} />
          <TotalRow label="Subtotal" value={fmt(doc.subtotal)} />
          {!!doc.vat_amount && (
            <TotalRow label={`VAT (${doc.vat_rate ?? 0}%)`} value={fmt(doc.vat_amount)} />
          )}
          {!!doc.discount_amount && (
            <TotalRow label="Discount" value={`-${fmt(doc.discount_amount)}`} />
          )}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
            <Text style={s.totalLabel}>Total</Text>
            <Text style={[s.totalLabel, { color: accent }]}>{fmt(doc.total_amount)}</Text>
          </View>
        </View>

        {/* Bank details */}
        {bank && (
          <View style={s.card}>
            <Text style={s.cardTitle}>Bank details</Text>
            <DetailRow label="Bank" value={bank.bank_name} />
            <DetailRow label="Account name" value={bank.account_name} />
            <DetailRow label="Account number" value={bank.account_number} />
            {bank.sort_code && <DetailRow label="Sort code" value={bank.sort_code} />}
          </View>
        )}

        {/* Notes */}
        {doc.notes && (
          <View style={s.card}>
            <Text style={s.cardTitle}>Notes</Text>
            <Text style={s.notesText}>{doc.notes}</Text>
          </View>
        )}

        {doc.terms && (
          <View style={s.card}>
            <Text style={s.cardTitle}>Terms & conditions</Text>
            <Text style={s.notesText}>{doc.terms}</Text>
          </View>
        )}

        {/* Actions */}
        <View style={s.actionsCard}>
          <TouchableOpacity style={s.actionRow} onPress={handleEdit}>
            <View style={[s.actionIcon, { backgroundColor: '#EEF2FF' }]}>
              <SquarePen size={16} color="#4F46E5" />
            </View>
            <Text style={s.actionLabel}>Edit document</Text>
            <Text style={s.chevron}>›</Text>
          </TouchableOpacity>

          <View style={s.divider} />
          <TouchableOpacity style={s.actionRow} onPress={handleSharePdf} disabled={pdfBusy}>
            <View style={[s.actionIcon, { backgroundColor: '#EEF2FF' }]}>
              {pdfBusy ? (
                <ActivityIndicator size="small" color="#4F46E5" />
              ) : (
                <Share2 size={16} color="#4F46E5" />
              )}
            </View>
            <Text style={s.actionLabel}>Share PDF</Text>
            <Text style={s.chevron}>›</Text>
          </TouchableOpacity>

          <View style={s.divider} />
          <TouchableOpacity style={s.actionRow} onPress={handleTogglePublic} disabled={togglingPublic}>
            <View style={[s.actionIcon, { backgroundColor: doc.is_public ? '#D1FAE5' : '#F1F5F9' }]}>
              {togglingPublic ? (
                <ActivityIndicator size="small" color="#065F46" />
              ) : doc.is_public ? (
                <Globe size={16} color="#065F46" />
              ) : (
                <Lock size={16} color="#64748B" />
              )}
            </View>
            <Text style={[s.actionLabel, doc.is_public && { color: '#065F46' }]}>
              {doc.is_public ? 'Make private' : 'Make public'}
            </Text>
            <Text style={s.chevron}>›</Text>
          </TouchableOpacity>

          {doc.is_public && doc.public_slug ? (
            <>
              <View style={s.divider} />
              <TouchableOpacity style={s.actionRow} onPress={copyLink} disabled={pdfBusy}>
                <View style={[s.actionIcon, { backgroundColor: '#ECFDF5' }]}>
                  <Copy size={16} color="#065F46" />
                </View>
                <Text style={[s.actionLabel, { color: '#065F46' }]}>Copy website link</Text>
                <Text style={s.chevron}>›</Text>
              </TouchableOpacity>
            </>
          ) : null}

          {canMarkPaid && (
            <>
              <View style={s.divider} />
              <TouchableOpacity
                style={s.actionRow}
                onPress={() => navigateToCreateFlow(rootNav, 'MarkPaidConfirm', { documentId })}
              >
                <View style={[s.actionIcon, { backgroundColor: '#D1FAE5' }]}>
                  <CircleCheckBig size={16} color="#065F46" />
                </View>
                <Text style={[s.actionLabel, { color: '#065F46' }]}>Mark as paid</Text>
                <Text style={s.chevron}>›</Text>
              </TouchableOpacity>
            </>
          )}

          {canViewInvoice && (
            <>
              <View style={s.divider} />
              <TouchableOpacity
                style={s.actionRow}
                onPress={() => navigation.push('DocumentDetail', { documentId: childInvoiceId! })}
              >
                <View style={[s.actionIcon, { backgroundColor: '#EEF2FF' }]}>
                  <Eye size={16} color="#4F46E5" />
                </View>
                <Text style={[s.actionLabel, { color: '#4F46E5' }]}>View invoice</Text>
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
                  <FileText size={16} color="#4F46E5" />
                </View>
                <Text style={[s.actionLabel, { color: '#4F46E5' }]}>Convert to invoice</Text>
                <Text style={s.chevron}>›</Text>
              </TouchableOpacity>
            </>
          )}

          {canViewReceipt && (
            <>
              <View style={s.divider} />
              <TouchableOpacity
                style={s.actionRow}
                onPress={() => navigation.push('DocumentDetail', { documentId: childReceiptId! })}
              >
                <View style={[s.actionIcon, { backgroundColor: '#D1FAE5' }]}>
                  <Eye size={16} color="#10B981" />
                </View>
                <Text style={[s.actionLabel, { color: '#10B981' }]}>View receipt</Text>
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
                  <Image source={receiptIcon} style={s.actionIconImage} resizeMode="contain" />
                </View>
                <Text style={[s.actionLabel, { color: '#10B981' }]}>Issue receipt</Text>
                <Text style={s.chevron}>›</Text>
              </TouchableOpacity>
            </>
          )}

          {canCancel && (
            <>
              <View style={s.divider} />
              <TouchableOpacity style={s.actionRow} onPress={handleCancel}>
                <View style={[s.actionIcon, { backgroundColor: '#FEF3C7' }]}>
                  <Ban size={16} color="#B45309" />
                </View>
                <Text style={[s.actionLabel, { color: '#B45309' }]}>Mark cancelled</Text>
                <Text style={s.chevron}>›</Text>
              </TouchableOpacity>
            </>
          )}

          <View style={s.divider} />
          <TouchableOpacity style={s.actionRow} onPress={handleDelete}>
            <View style={[s.actionIcon, { backgroundColor: '#FEE2E2' }]}>
              <Trash2 size={16} color="#DC2626" />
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
  visibilityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  visibilityText: { fontSize: 10, fontWeight: '600' },
  totalText: { fontSize: 18, fontWeight: '700' },
  publicLinkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  publicLinkLabel: { fontSize: 11, fontWeight: '600', color: '#065F46' },
  publicLinkUrl: { flex: 1, fontSize: 11, color: '#047857' },
  copyLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  copyLinkText: { fontSize: 11, fontWeight: '600', color: '#065F46' },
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
  actionIconImage: { width: 18, height: 18 },
  actionLabel: { flex: 1, fontSize: 14, fontWeight: '500', color: '#0F172A' },
  chevron: { fontSize: 18, color: '#CBD5E1' },
})
