import React, { useCallback, useEffect, useState } from 'react'
import { View, Text, Image, TouchableOpacity, StyleSheet, ScrollView, Alert, Modal, Pressable } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { RouteProp, useNavigation } from '@react-navigation/native'
import { ChevronLeft, SquarePen, Trash2, Plus, ClipboardList, FileText, LucideIcon } from 'lucide-react-native'
import { ClientsStackParams } from '../../navigation/types'
import { getClient, getClientDocuments, deleteClient } from '../../services/clients'
import { symbolFor } from '../../constants/currencies'
import { Client, DocumentType } from '../../types/database'
import Loader from '../../components/Loader'
import { getStatusBadge } from '../../utils/documentStatus'
import { useDateFormat } from '../../hooks/useDateFormat'
import { navigateToDocumentDetail, navigateToCreateFlow } from '../../navigation/navigationHelpers'
import { NavigationProp } from '@react-navigation/native'
import { MainTabParams, RootStackParams } from '../../navigation/types'

const receiptIcon = require('../../assets/receipt.jpeg')

const DOC_TYPES: { type: DocumentType; label: string; desc: string; iconBg: string; icon?: LucideIcon; image?: any }[] = [
  { type: 'estimate', label: 'Estimate', desc: 'Quote a job before it starts', iconBg: '#EEF2FF', icon: ClipboardList },
  { type: 'invoice', label: 'Invoice', desc: 'Bill this client for your work', iconBg: '#C7D2FE', icon: FileText },
  { type: 'receipt', label: 'Receipt', desc: 'Confirm a payment was received', iconBg: '#FFFBEB', image: receiptIcon },
]

type Props = {
  navigation: NativeStackNavigationProp<ClientsStackParams, 'ClientDetail'>
  route: RouteProp<ClientsStackParams, 'ClientDetail'>
}

interface DocRow {
  id: string
  document_number: string
  document_type: string
  status: string
  total_amount: number
  currency: string | null
  issue_date: string
  due_date?: string | null
}

export default function ClientDetailScreen({ navigation, route }: Props) {
  const { clientId } = route.params
  const rootNav = useNavigation<NavigationProp<RootStackParams>>()
  const tabNav = useNavigation<NavigationProp<MainTabParams>>()
  const { formatDate } = useDateFormat()
  const [client, setClient] = useState<Client | null>(null)
  const [docs, setDocs] = useState<DocRow[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateSheet, setShowCreateSheet] = useState(false)

  const load = useCallback(async () => {
    const [{ data: clientData }, { data: docData }] = await Promise.all([
      getClient(clientId),
      getClientDocuments(clientId),
    ])
    if (clientData) setClient(clientData)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if (docData) setDocs(docData as any as DocRow[])
    setLoading(false)
  }, [clientId])

  useEffect(() => {
    setLoading(true)
    load()
  }, [load])

  const handleDelete = () => {
    Alert.alert(
      'Delete client',
      `Are you sure you want to delete ${client?.name}? Their past documents will be kept, but no longer linked to this client.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteClient(clientId)
            navigation.goBack()
          },
        },
      ],
    )
  }

  const openDocument = (documentId: string) => {
    navigateToDocumentDetail(tabNav, documentId)
  }

  const startCreate = (type: DocumentType) => {
    setShowCreateSheet(false)
    navigateToCreateFlow(rootNav, 'TemplatePicker', { documentType: type, clientId })
  }

  if (loading || !client) {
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

  const totalBilled = docs.reduce((sum, d) => sum + (d.total_amount ?? 0), 0)
  const currency = docs[0]?.currency ?? 'NGN'
  const fmt = (n: number) =>
    `${symbolFor(currency)}${n.toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.navBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 4 }}>
          <ChevronLeft size={22} color="#64748B" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.navTitle}>{client.name}</Text>
        </View>
        <TouchableOpacity onPress={() => navigation.navigate('ClientForm', { clientId })} style={s.navAction}>
          <SquarePen size={16} color="#64748B" />
        </TouchableOpacity>
        <TouchableOpacity onPress={handleDelete} style={s.navAction}>
          <Trash2 size={16} color="#64748B" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <View style={s.statusCard}>
          <Text style={s.totalLabel}>Total billed</Text>
          <Text style={s.totalValue}>{fmt(totalBilled)}</Text>
          <Text style={s.docCountText}>{docs.length} document{docs.length !== 1 ? 's' : ''}</Text>
        </View>

        <View style={s.card}>
          <Text style={s.cardTitle}>Contact</Text>
          <DetailRow label="Email" value={client.email ?? '—'} />
          <DetailRow label="Phone" value={client.phone ?? '—'} />
          <DetailRow label="Address" value={client.address ?? '—'} />
          {client.tax_id && <DetailRow label="Tax ID" value={client.tax_id} />}
        </View>

        {client.notes && (
          <View style={s.card}>
            <Text style={s.cardTitle}>Notes</Text>
            <Text style={s.notesText}>{client.notes}</Text>
          </View>
        )}

        <View style={s.card}>
          <View style={s.cardHeadRow}>
            <Text style={s.cardTitle}>Documents</Text>
            <TouchableOpacity style={s.addDocBtn} onPress={() => setShowCreateSheet(true)}>
              <Plus size={16} color="#4F46E5" />
            </TouchableOpacity>
          </View>
          {docs.length === 0 ? (
            <Text style={s.dimText}>No documents yet</Text>
          ) : (
            docs.map((d, idx) => {
              const sc = getStatusBadge({
                document_type: d.document_type as DocumentType,
                status: d.status as any,
                due_date: d.due_date,
              })
              return (
                <TouchableOpacity key={d.id} onPress={() => openDocument(d.id)}>
                  {idx > 0 && <View style={s.divider} />}
                  <View style={s.docRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={s.docNumber}>{d.document_number}</Text>
                      <Text style={s.dimText}>{formatDate(d.issue_date)}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: 4 }}>
                      <Text style={s.docAmount}>{fmt(d.total_amount)}</Text>
                      <View style={[s.badge, { backgroundColor: sc.bg }]}>
                        <Text style={[s.badgeText, { color: sc.text }]}>{sc.label}</Text>
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              )
            })
          )}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Create document sheet */}
      <Modal visible={showCreateSheet} transparent animationType="slide" onRequestClose={() => setShowCreateSheet(false)}>
        <Pressable style={s.sheetBackdrop} onPress={() => setShowCreateSheet(false)}>
          <Pressable style={s.sheet} onPress={() => {}}>
            <View style={s.sheetHandle} />
            <Text style={s.sheetTitle}>New document for {client.name}</Text>
            {DOC_TYPES.map(dt => (
              <TouchableOpacity key={dt.type} style={s.sheetRow} onPress={() => startCreate(dt.type)} activeOpacity={0.75}>
                <View style={[s.sheetIconBox, { backgroundColor: dt.iconBg }]}>
                  {dt.image ? (
                    <Image source={dt.image} style={s.sheetIconImage} resizeMode="contain" />
                  ) : (
                    dt.icon && <dt.icon size={18} color="#334155" />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.sheetRowLabel}>{dt.label}</Text>
                  <Text style={s.sheetRowDesc}>{dt.desc}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </Pressable>
        </Pressable>
      </Modal>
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
  navAction: { padding: 6 },
  scroll: { padding: 16, gap: 12 },
  statusCard: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#EEF2FF',
  },
  totalLabel: { fontSize: 12, color: '#4338CA', fontWeight: '600' },
  totalValue: { fontSize: 24, fontWeight: '700', color: '#0F172A', marginTop: 4 },
  docCountText: { fontSize: 12, color: '#64748B', marginTop: 4 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    gap: 6,
    marginTop: 12,
  },
  cardTitle: { fontSize: 12, fontWeight: '700', color: '#94A3B8', letterSpacing: 0.5, marginBottom: 4 },
  cardHeadRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  addDocBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: { height: 1, backgroundColor: '#F1F5F9', marginVertical: 10 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  detailLabel: { fontSize: 12, color: '#94A3B8', flex: 1 },
  detailValue: { fontSize: 12, color: '#0F172A', fontWeight: '500', flex: 2, textAlign: 'right' },
  notesText: { fontSize: 13, color: '#475569', lineHeight: 20 },
  dimText: { fontSize: 12, color: '#94A3B8' },
  docRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  docNumber: { fontSize: 13, fontWeight: '600', color: '#0F172A', marginBottom: 2 },
  docAmount: { fontSize: 13, fontWeight: '600', color: '#0F172A' },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  badgeText: { fontSize: 10, fontWeight: '600' },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#E2E8F0',
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 16,
  },
  sheetTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A', marginBottom: 14 },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    marginBottom: 10,
  },
  sheetIconBox: {
    width: 40,
    height: 40,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetIconImage: { width: 22, height: 22 },
  sheetRowLabel: { fontSize: 13, fontWeight: '600', color: '#0F172A', marginBottom: 1 },
  sheetRowDesc: { fontSize: 11, color: '#64748B' },
})
