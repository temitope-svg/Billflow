import React, { useEffect, useRef, useState } from 'react'
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { RouteProp } from '@react-navigation/native'
import { CreateStackParams } from '../../navigation/types'
import { useAuth } from '../../hooks/useAuth'
import { getProfile } from '../../services/profile'
import { getDocumentWithDetails, createDocument } from '../../services/documents'
import { DocumentType, UserProfile, LineItem } from '../../types/database'

type Props = {
  navigation: NativeStackNavigationProp<CreateStackParams, 'DocumentDetails'>
  route: RouteProp<CreateStackParams, 'DocumentDetails'>
}

interface ItemForm {
  _key: string
  description: string
  quantity: string
  unit: string
  unit_price: string
}

const today = () => new Date().toISOString().split('T')[0]
const newItem = (): ItemForm => ({
  _key: String(Date.now() + Math.random()),
  description: '',
  quantity: '1',
  unit: '',
  unit_price: '',
})

const PAYMENT_METHODS = ['Bank transfer', 'Cash', 'POS', 'Cheque']

const DOC_TITLE: Record<DocumentType, string> = {
  estimate: 'Estimate details',
  invoice: 'Invoice details',
  receipt: 'Receipt details',
}

export default function DocumentDetailsScreen({ navigation, route }: Props) {
  const { templateId, documentType, parentId } = route.params
  const { user } = useAuth()
  const scrollRef = useRef<ScrollView>(null)

  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loadingInit, setLoadingInit] = useState(true)
  const [saving, setSaving] = useState(false)
  const [carriedOver, setCarriedOver] = useState(false)

  // Client
  const [clientName, setClientName] = useState('')
  const [clientEmail, setClientEmail] = useState('')
  const [clientPhone, setClientPhone] = useState('')
  const [clientAddress, setClientAddress] = useState('')

  // Dates
  const [issueDate, setIssueDate] = useState(today())
  const [dueDate, setDueDate] = useState('')
  const [validUntil, setValidUntil] = useState('')
  const [paidDate, setPaidDate] = useState(today())
  const [paymentMethod, setPaymentMethod] = useState('Bank transfer')
  const [paymentRef, setPaymentRef] = useState('')

  // Line items
  const [lineItems, setLineItems] = useState<ItemForm[]>([newItem()])
  const [readonlyItems, setReadonlyItems] = useState<LineItem[]>([])

  // Financial
  const [vatRate, setVatRate] = useState('')
  const [discountAmount, setDiscountAmount] = useState('')
  const [bankName, setBankName] = useState('')
  const [accountName, setAccountName] = useState('')
  const [accountNumber, setAccountNumber] = useState('')

  // Notes
  const [notes, setNotes] = useState('')

  useEffect(() => {
    if (!user) return
    const init = async () => {
      const [profileRes, parentRes] = (await Promise.all([
        getProfile(user.id),
        parentId ? getDocumentWithDetails(parentId) : Promise.resolve(null),
      ])) as any[]

      if (profileRes.data) {
        setProfile(profileRes.data as unknown as UserProfile)
        // Pre-fill bank details from profile if available
        if ((profileRes.data as any).bank_name) setBankName((profileRes.data as any).bank_name)
      }

      if (parentRes?.data) {
        const parent = parentRes.data as any
        setCarriedOver(true)
        // Carry over client
        if (parent.recipient) {
          setClientName(parent.recipient.name ?? '')
          setClientEmail(parent.recipient.email ?? '')
          setClientPhone(parent.recipient.phone ?? '')
          setClientAddress(parent.recipient.address ?? '')
        }
        // Carry over bank details
        if (parent.bank_details) {
          setBankName(parent.bank_details.bank_name ?? '')
          setAccountName(parent.bank_details.account_name ?? '')
          setAccountNumber(parent.bank_details.account_number ?? '')
        }
        // For receipt: show items as read-only
        if (documentType === 'receipt') {
          setReadonlyItems(parent.line_items ?? [])
        } else {
          // For invoice from estimate: pre-fill editable items
          setLineItems(
            (parent.line_items ?? []).map((li: LineItem) => ({
              _key: li.id,
              description: li.description,
              quantity: String(li.quantity),
              unit: li.unit ?? '',
              unit_price: String(li.unit_price),
            }))
          )
        }
      }

      setLoadingInit(false)
    }
    init()
  }, [user, parentId, documentType])

  // ── Calculations ───────────────────────────────────────────

  const items = documentType === 'receipt' ? readonlyItems : lineItems
  const subtotal = documentType === 'receipt'
    ? readonlyItems.reduce((s, i) => s + i.total_price, 0)
    : lineItems.reduce((s, i) => {
        const q = parseFloat(i.quantity) || 0
        const p = parseFloat(i.unit_price) || 0
        return s + q * p
      }, 0)

  const vatAmt = subtotal * ((parseFloat(vatRate) || 0) / 100)
  const discAmt = parseFloat(discountAmount) || 0
  const total = subtotal + vatAmt - discAmt

  // ── Line item helpers ──────────────────────────────────────

  const updateItem = (key: string, field: keyof ItemForm, value: string) =>
    setLineItems(prev => prev.map(i => i._key === key ? { ...i, [field]: value } : i))

  const removeItem = (key: string) =>
    setLineItems(prev => prev.filter(i => i._key !== key))

  // ── Submit ─────────────────────────────────────────────────

  const handlePreview = async () => {
    if (!user) return
    if (!clientName.trim()) { Alert.alert('Required', 'Client name is required'); return }
    if (documentType !== 'receipt' && lineItems.every(i => !i.description.trim())) {
      Alert.alert('Required', 'Add at least one line item'); return
    }

    setSaving(true)

    const payload = {
      document: {
        user_id: user.id,
        template_id: templateId,
        document_type: documentType,
        status: 'draft' as const,
        issue_date: issueDate || today(),
        due_date: dueDate || null,
        valid_until: validUntil || null,
        paid_date: documentType === 'receipt' ? (paidDate || today()) : null,
        payment_method: documentType === 'receipt' ? paymentMethod : null,
        payment_reference: documentType === 'receipt' ? (paymentRef || null) : null,
        notes: notes || null,
        subtotal,
        vat_rate: vatRate ? parseFloat(vatRate) : null,
        vat_amount: vatAmt || null,
        discount_amount: discAmt || null,
        total_amount: total,
        currency: profile?.currency ?? 'NGN',
        use_signature: false,
        parent_id: parentId ?? null,
      },
      sender: {
        business_name: profile?.business_name ?? user.email ?? 'My Business',
        email: profile?.email ?? user.email ?? '',
        address: profile?.address ?? null,
        phone: profile?.phone ?? null,
        logo_url: profile?.logo_url ?? null,
        tax_id: profile?.tax_id ?? null,
        signature_url: profile?.signature_url ?? null,
      },
      recipient: {
        name: clientName.trim(),
        email: clientEmail || null,
        phone: clientPhone || null,
        address: clientAddress || null,
      },
      lineItems: documentType === 'receipt'
        ? readonlyItems.map((li, i) => ({
            position: i + 1,
            description: li.description,
            quantity: li.quantity,
            unit: li.unit,
            unit_price: li.unit_price,
            total_price: li.total_price,
          }))
        : lineItems
            .filter(i => i.description.trim())
            .map((i, idx) => {
              const qty = parseFloat(i.quantity) || 1
              const price = parseFloat(i.unit_price) || 0
              return {
                position: idx + 1,
                description: i.description.trim(),
                quantity: qty,
                unit: i.unit || null,
                unit_price: price,
                total_price: qty * price,
              }
            }),
      bankDetails:
        bankName.trim()
          ? { bank_name: bankName, account_name: accountName, account_number: accountNumber, sort_code: null }
          : undefined,
    }

    const { data, error } = await createDocument(payload as any)
    setSaving(false)

    if (error) { Alert.alert('Error', error.message); return }
    navigation.navigate('DocumentPreview', { documentId: (data as any).id })
  }

  // ── Render helpers ─────────────────────────────────────────

  const formatCurrency = (n: number) => {
    const sym = profile?.currency === 'NGN' ? '₦' : '$'
    return `${sym}${n.toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`
  }

  const AutoBadge = ({ label }: { label: string }) => (
    <View style={s.badge}><Text style={s.badgeText}>{label}</Text></View>
  )

  const SectionHead = ({ title, badge }: { title: string; badge?: string }) => (
    <View style={s.sectionHead}>
      <Text style={s.sectionTitle}>{title}</Text>
      {badge && <AutoBadge label={badge} />}
    </View>
  )

  const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <View style={s.field}>
      <Text style={s.fieldLabel}>{label}</Text>
      {children}
    </View>
  )

  if (loadingInit) {
    return (
      <SafeAreaView style={s.safe}>
        <ActivityIndicator color="#4F46E5" style={{ flex: 1 }} />
      </SafeAreaView>
    )
  }

  const title = DOC_TITLE[documentType]
  const conversionSub = parentId ? (documentType === 'receipt' ? 'Converted from invoice' : 'Converted from estimate') : null

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      {/* Nav bar */}
      <View style={s.navBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 4 }}>
          <Text style={s.backArrow}>←</Text>
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.navTitle}>{title}</Text>
          {conversionSub && <Text style={s.navSub}>{conversionSub}</Text>}
        </View>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={s.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* FROM */}
          <SectionHead title="From" badge="auto-filled" />
          <View style={[s.inp, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}>
            <Text style={s.inpText}>{profile?.business_name ?? user?.email ?? 'Your business'}</Text>
            <Text style={{ color: '#94A3B8', fontSize: 14 }}>✎</Text>
          </View>
          {profile?.address && (
            <View style={[s.inp, { marginTop: 6 }]}>
              <Text style={s.inpSubText}>{profile.address} · {profile.email}</Text>
            </View>
          )}

          {/* TO */}
          <SectionHead title="To (client)" badge={carriedOver ? 'carried over' : undefined} />
          <Field label="Client name">
            <TextInput style={s.inpEdit} placeholder="Client name" value={clientName} onChangeText={setClientName} placeholderTextColor="#94A3B8" />
          </Field>
          <View style={s.row2}>
            <View style={{ flex: 1 }}>
              <Text style={s.fieldLabel}>Email</Text>
              <TextInput style={s.inpEdit} placeholder="Email" value={clientEmail} onChangeText={setClientEmail} keyboardType="email-address" autoCapitalize="none" placeholderTextColor="#94A3B8" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.fieldLabel}>Phone</Text>
              <TextInput style={s.inpEdit} placeholder="Phone" value={clientPhone} onChangeText={setClientPhone} keyboardType="phone-pad" placeholderTextColor="#94A3B8" />
            </View>
          </View>
          <TextInput style={[s.inpEdit, { marginTop: 6 }]} placeholder="Address (optional)" value={clientAddress} onChangeText={setClientAddress} placeholderTextColor="#94A3B8" />

          {/* DOCUMENT INFO */}
          <SectionHead title="Document info" />
          <View style={s.row2}>
            <View style={{ flex: 1 }}>
              <Text style={s.fieldLabel}>Issue date</Text>
              <TextInput style={s.inpEdit} value={issueDate} onChangeText={setIssueDate} placeholder="YYYY-MM-DD" placeholderTextColor="#94A3B8" />
            </View>
            {documentType === 'invoice' && (
              <View style={{ flex: 1 }}>
                <Text style={s.fieldLabel}>Due date</Text>
                <TextInput style={s.inpEdit} value={dueDate} onChangeText={setDueDate} placeholder="YYYY-MM-DD" placeholderTextColor="#94A3B8" />
              </View>
            )}
            {documentType === 'estimate' && (
              <View style={{ flex: 1 }}>
                <Text style={s.fieldLabel}>Valid until</Text>
                <TextInput style={s.inpEdit} value={validUntil} onChangeText={setValidUntil} placeholder="YYYY-MM-DD" placeholderTextColor="#94A3B8" />
              </View>
            )}
          </View>

          {/* PAYMENT (receipt only) */}
          {documentType === 'receipt' && (
            <>
              <SectionHead title="Payment details" />
              <View style={s.row2}>
                <View style={{ flex: 1 }}>
                  <Text style={s.fieldLabel}>Date paid</Text>
                  <TextInput style={s.inpEdit} value={paidDate} onChangeText={setPaidDate} placeholder="YYYY-MM-DD" placeholderTextColor="#94A3B8" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.fieldLabel}>Method</Text>
                  <View style={s.methodPicker}>
                    <Text style={s.inpText} numberOfLines={1}>{paymentMethod}</Text>
                    <Text style={{ color: '#94A3B8', fontSize: 12 }}>▼</Text>
                  </View>
                </View>
              </View>
              <View style={s.methodChips}>
                {PAYMENT_METHODS.map(m => (
                  <TouchableOpacity
                    key={m}
                    style={[s.methodChip, paymentMethod === m && s.methodChipActive]}
                    onPress={() => setPaymentMethod(m)}
                  >
                    <Text style={[s.methodChipText, paymentMethod === m && s.methodChipTextActive]}>{m}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Field label="Reference / transaction no.">
                <TextInput style={s.inpEdit} placeholder="e.g. TRX-00123456" value={paymentRef} onChangeText={setPaymentRef} placeholderTextColor="#94A3B8" />
              </Field>
            </>
          )}

          {/* LINE ITEMS */}
          {documentType !== 'receipt' ? (
            <>
              <SectionHead title="Line items" badge={carriedOver ? 'carried over' : undefined} />
              {lineItems.map((item, idx) => (
                <View key={item._key} style={s.lineItem}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                    <TextInput
                      style={[s.inpEdit, { flex: 1, marginRight: 8 }]}
                      placeholder={`Item ${idx + 1} description`}
                      value={item.description}
                      onChangeText={v => updateItem(item._key, 'description', v)}
                      placeholderTextColor="#94A3B8"
                    />
                    {lineItems.length > 1 && (
                      <TouchableOpacity onPress={() => removeItem(item._key)} style={{ paddingTop: 10 }}>
                        <Text style={{ color: '#94A3B8', fontSize: 16 }}>🗑</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                  <View style={s.row3}>
                    <TextInput style={[s.inpEdit, { flex: 1 }]} placeholder="Qty" value={item.quantity} onChangeText={v => updateItem(item._key, 'quantity', v)} keyboardType="decimal-pad" placeholderTextColor="#94A3B8" />
                    <TextInput style={[s.inpEdit, { flex: 1.2 }]} placeholder="Unit price" value={item.unit_price} onChangeText={v => updateItem(item._key, 'unit_price', v)} keyboardType="decimal-pad" placeholderTextColor="#94A3B8" />
                    <View style={[s.inpEdit, { flex: 1, justifyContent: 'center' }]}>
                      <Text style={[s.inpText, { color: '#4F46E5' }]}>
                        {item.quantity && item.unit_price
                          ? `₦${((parseFloat(item.quantity) || 0) * (parseFloat(item.unit_price) || 0)).toLocaleString()}`
                          : '—'}
                      </Text>
                    </View>
                  </View>
                </View>
              ))}
              <TouchableOpacity style={s.addItem} onPress={() => setLineItems(prev => [...prev, newItem()])}>
                <Text style={s.addItemText}>+ Add item</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <SectionHead title="Items" badge="carried over" />
              {readonlyItems.map(li => (
                <View key={li.id} style={s.readonlyItem}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.readonlyDesc}>{li.description}</Text>
                    <Text style={s.readonlySub}>{li.quantity} {li.unit ?? 'unit'}s @ ₦{li.unit_price.toLocaleString()}</Text>
                  </View>
                  <Text style={s.readonlyAmount}>₦{li.total_price.toLocaleString()}</Text>
                </View>
              ))}
            </>
          )}

          {/* TAX & DISCOUNT (invoice only) */}
          {documentType === 'invoice' && (
            <>
              <SectionHead title="Tax & discount" />
              <View style={s.row2}>
                <View style={{ flex: 1 }}>
                  <Text style={s.fieldLabel}>VAT (%)</Text>
                  <TextInput style={s.inpEdit} placeholder="0.00" value={vatRate} onChangeText={setVatRate} keyboardType="decimal-pad" placeholderTextColor="#94A3B8" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.fieldLabel}>Discount (₦)</Text>
                  <TextInput style={s.inpEdit} placeholder="0.00" value={discountAmount} onChangeText={setDiscountAmount} keyboardType="decimal-pad" placeholderTextColor="#94A3B8" />
                </View>
              </View>
            </>
          )}

          {/* BANK DETAILS (invoice only) */}
          {(documentType === 'invoice') && (
            <>
              <SectionHead title="Bank details" />
              <Field label="Bank name">
                <TextInput style={s.inpEdit} placeholder="e.g. Zenith Bank" value={bankName} onChangeText={setBankName} placeholderTextColor="#94A3B8" />
              </Field>
              <View style={s.row2}>
                <View style={{ flex: 1 }}>
                  <Text style={s.fieldLabel}>Account name</Text>
                  <TextInput style={s.inpEdit} placeholder="Account name" value={accountName} onChangeText={setAccountName} placeholderTextColor="#94A3B8" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.fieldLabel}>Account no.</Text>
                  <TextInput style={s.inpEdit} placeholder="0123456789" value={accountNumber} onChangeText={setAccountNumber} keyboardType="number-pad" placeholderTextColor="#94A3B8" />
                </View>
              </View>
            </>
          )}

          {/* SUMMARY */}
          <SectionHead title="Summary" />
          <View style={s.summaryBox}>
            <SummaryRow label="Subtotal" value={formatCurrency(subtotal)} />
            {vatRate ? <SummaryRow label={`VAT (${vatRate}%)`} value={formatCurrency(vatAmt)} /> : null}
            {discountAmount ? <SummaryRow label="Discount" value={`-${formatCurrency(discAmt)}`} /> : null}
            <View style={s.divider} />
            <SummaryRow label={documentType === 'receipt' ? 'Amount paid' : 'Total'} value={formatCurrency(total)} accent />
          </View>

          {/* NOTES */}
          <SectionHead title="Notes" />
          <TextInput
            style={[s.inpEdit, { height: 72, textAlignVertical: 'top', paddingTop: 10 }]}
            placeholder={documentType === 'receipt' ? 'Thank you message or notes...' : 'Add a note for your client...'}
            value={notes}
            onChangeText={setNotes}
            multiline
            placeholderTextColor="#94A3B8"
          />

          <View style={{ height: 90 }} />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* CTA */}
      <View style={s.cta}>
        <TouchableOpacity style={[s.ctaBtn, saving && { opacity: 0.6 }]} onPress={handlePreview} disabled={saving}>
          {saving
            ? <ActivityIndicator color="#fff" />
            : <Text style={s.ctaBtnText}>Preview {documentType}</Text>}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  )
}

function SummaryRow({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <View style={s.summaryRow}>
      <Text style={[s.summaryLabel, accent && { fontWeight: '700', color: '#0F172A' }]}>{label}</Text>
      <Text style={[s.summaryValue, accent && { fontWeight: '700', color: '#4F46E5', fontSize: 15 }]}>{value}</Text>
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
  navSub: { fontSize: 11, color: '#10B981', fontWeight: '500' },
  scroll: { padding: 16, paddingTop: 12 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 18, marginBottom: 10 },
  sectionTitle: { fontSize: 12, fontWeight: '700', color: '#0F172A', textTransform: 'uppercase', letterSpacing: 0.4 },
  badge: { paddingHorizontal: 8, paddingVertical: 2, backgroundColor: '#EEF2FF', borderRadius: 10 },
  badgeText: { fontSize: 9, color: '#4F46E5', fontWeight: '600' },
  field: { marginBottom: 8 },
  fieldLabel: { fontSize: 12, color: '#64748B', fontWeight: '500', marginBottom: 5 },
  inp: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  inpEdit: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    height: 42,
    fontSize: 14,
    color: '#0F172A',
  },
  inpText: { fontSize: 13, color: '#0F172A' },
  inpSubText: { fontSize: 11, color: '#64748B' },
  row2: { flexDirection: 'row', gap: 10, marginBottom: 8 },
  row3: { flexDirection: 'row', gap: 8 },
  methodPicker: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    height: 42,
  },
  methodChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  methodChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  methodChipActive: { backgroundColor: '#EEF2FF', borderColor: '#4F46E5', borderWidth: 1.5 },
  methodChipText: { fontSize: 12, color: '#64748B', fontWeight: '500' },
  methodChipTextActive: { color: '#3730A3', fontWeight: '600' },
  lineItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 10,
    marginBottom: 8,
  },
  addItem: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    marginBottom: 8,
  },
  addItemText: { fontSize: 13, color: '#4F46E5', fontWeight: '600' },
  readonlyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    marginBottom: 8,
  },
  readonlyDesc: { fontSize: 13, fontWeight: '500', color: '#0F172A' },
  readonlySub: { fontSize: 11, color: '#64748B', marginTop: 2 },
  readonlyAmount: { fontSize: 13, fontWeight: '600', color: '#4F46E5' },
  summaryBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    gap: 6,
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between' },
  summaryLabel: { fontSize: 13, color: '#64748B' },
  summaryValue: { fontSize: 13, color: '#0F172A' },
  divider: { height: 1, backgroundColor: '#E2E8F0', marginVertical: 4 },
  cta: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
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
  ctaBtnText: { fontSize: 16, fontWeight: '600', color: '#FFFFFF', textTransform: 'capitalize' },
})
