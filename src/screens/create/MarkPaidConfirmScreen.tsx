import React, { useEffect, useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { RouteProp } from '@react-navigation/native'
import { ChevronLeft, Calendar, Info } from 'lucide-react-native'
import { CreateStackParams } from '../../navigation/types'
import { getDocumentWithDetails, markDocumentPaid } from '../../services/documents'
import { symbolFor } from '../../constants/currencies'
import { DocumentWithDetails } from '../../types/database'
import Loader from '../../components/Loader'

type Props = {
  navigation: NativeStackNavigationProp<CreateStackParams, 'MarkPaidConfirm'>
  route: RouteProp<CreateStackParams, 'MarkPaidConfirm'>
}

const PAYMENT_METHODS = ['Bank transfer', 'Cash', 'POS', 'Cheque']

const today = () => new Date().toISOString().split('T')[0]

const formatAmt = (n: number, currency?: string | null) =>
  `${symbolFor(currency)}${n.toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`

export default function MarkPaidConfirmScreen({ navigation, route }: Props) {
  const { documentId } = route.params
  const [doc, setDoc] = useState<DocumentWithDetails | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [paidDate, setPaidDate] = useState(today())
  const [method, setMethod] = useState('Bank transfer')
  const [reference, setReference] = useState('')

  useEffect(() => {
    getDocumentWithDetails(documentId).then(({ data }) => {
      if (data) setDoc(data as unknown as DocumentWithDetails)
      setLoading(false)
    })
  }, [documentId])

  const handleConfirm = async () => {
    if (!doc) return
    setSaving(true)
    const { error } = await markDocumentPaid(documentId, paidDate, method, reference || undefined)
    setSaving(false)

    if (error) { Alert.alert('Error', error.message); return }

    // Navigate to receipt creation flow
    navigation.navigate('TemplatePicker', { documentType: 'receipt', parentId: documentId })
  }

  if (loading || !doc) {
    return (
      <SafeAreaView style={s.safe}>
        <Loader style={{ flex: 1 }} />
      </SafeAreaView>
    )
  }

  const subtitle = `${doc.document_number} · ${doc.recipient?.name ?? '—'} · ${formatAmt(doc.total_amount, doc.currency)}`

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      {/* Nav */}
      <View style={s.navBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 4 }}>
          <ChevronLeft size={22} color="#64748B" />
        </TouchableOpacity>
        <Text style={s.navTitle}>Mark as paid</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={s.headerBox}>
          <View style={s.nairaIcon}>
            <Text style={{ fontSize: 24 }}>{symbolFor(doc.currency)}</Text>
          </View>
          <Text style={s.confirmTitle}>Confirm payment</Text>
          <Text style={s.confirmSub}>{subtitle}</Text>
        </View>

        {/* Date paid */}
        <View style={s.field}>
          <Text style={s.label}>Date paid</Text>
          <View style={s.inputRow}>
            <TextInput
              style={s.input}
              value={paidDate}
              onChangeText={setPaidDate}
              placeholder="YYYY-MM-DD"
              placeholderTextColor="#94A3B8"
            />
            <View style={{ paddingRight: 12 }}>
              <Calendar size={16} color="#94A3B8" />
            </View>
          </View>
        </View>

        {/* Payment method */}
        <View style={s.field}>
          <Text style={s.label}>Payment method</Text>
          <View style={s.chips}>
            {PAYMENT_METHODS.map(m => (
              <TouchableOpacity
                key={m}
                style={[s.chip, method === m && s.chipActive]}
                onPress={() => setMethod(m)}
              >
                <Text style={[s.chipText, method === m && s.chipTextActive]}>{m}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Reference */}
        <View style={s.field}>
          <Text style={s.label}>Reference no. <Text style={s.optional}>(optional)</Text></Text>
          <TextInput
            style={s.inputFlat}
            placeholder="e.g. TRX-00456789"
            placeholderTextColor="#94A3B8"
            value={reference}
            onChangeText={setReference}
          />
        </View>

        {/* Info box */}
        <View style={s.infoBox}>
          <Info size={16} color="#10B981" style={{ marginTop: 1 }} />
          <Text style={s.infoText}>
            After confirming, you'll be taken to the{' '}
            <Text style={s.infoBold}>receipt details</Text> screen to review before saving.
          </Text>
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* CTAs */}
      <View style={s.ctas}>
        <TouchableOpacity
          style={[s.confirmBtn, saving && { opacity: 0.6 }]}
          onPress={handleConfirm}
          disabled={saving}
        >
          {saving
            ? <ActivityIndicator color="#fff" />
            : <Text style={s.confirmBtnText}>Confirm & generate receipt</Text>}
        </TouchableOpacity>
        <TouchableOpacity style={s.cancelBtn} onPress={() => navigation.goBack()}>
          <Text style={s.cancelBtnText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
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
  scroll: { padding: 20 },
  headerBox: { alignItems: 'center', gap: 6, paddingBottom: 20 },
  nairaIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  confirmTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  confirmSub: { fontSize: 12, color: '#64748B', textAlign: 'center' },
  field: { marginBottom: 18 },
  label: { fontSize: 13, fontWeight: '500', color: '#374151', marginBottom: 8 },
  optional: { color: '#94A3B8', fontWeight: '400' },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  input: { flex: 1, height: 46, paddingHorizontal: 14, fontSize: 14, color: '#0F172A' },
  inputFlat: {
    height: 46,
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    fontSize: 14,
    color: '#0F172A',
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  chipActive: { backgroundColor: '#EEF2FF', borderColor: '#4F46E5', borderWidth: 1.5 },
  chipText: { fontSize: 12, color: '#64748B', fontWeight: '500' },
  chipTextActive: { color: '#3730A3', fontWeight: '600' },
  infoBox: {
    backgroundColor: '#ECFDF5',
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
  infoText: { flex: 1, fontSize: 12, color: '#065F46', lineHeight: 19 },
  infoBold: { fontWeight: '700' },
  ctas: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  confirmBtn: {
    backgroundColor: '#10B981',
    borderRadius: 12,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  cancelBtn: {
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: { fontSize: 14, fontWeight: '600', color: '#64748B' },
})
