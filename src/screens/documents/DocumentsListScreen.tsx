import React, { useCallback, useEffect, useState } from 'react'
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  RefreshControl,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { DocumentsStackParams } from '../../navigation/types'
import { useAuth } from '../../hooks/useAuth'
import { getDocuments } from '../../services/documents'
import { DocumentType } from '../../types/database'

type Props = {
  navigation: NativeStackNavigationProp<DocumentsStackParams, 'DocumentsList'>
}

type FilterType = 'all' | DocumentType

interface DocRow {
  id: string
  document_number: string
  document_type: DocumentType
  status: string
  total_amount: number
  issue_date: string | null
  recipient: { name: string } | null
}

const TYPE_ACCENT: Record<DocumentType, string> = {
  estimate: '#F59E0B',
  invoice:  '#4F46E5',
  receipt:  '#10B981',
}

const TYPE_FAINT: Record<DocumentType, string> = {
  estimate: '#FEF3C7',
  invoice:  '#EEF2FF',
  receipt:  '#D1FAE5',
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

const TYPE_ICON: Record<DocumentType, string> = {
  estimate: '📋',
  invoice:  '🧾',
  receipt:  '✅',
}

const FILTERS: { key: FilterType; label: string }[] = [
  { key: 'all',      label: 'All' },
  { key: 'estimate', label: 'Estimates' },
  { key: 'invoice',  label: 'Invoices' },
  { key: 'receipt',  label: 'Receipts' },
]

const formatDate = (iso: string | null) => {
  if (!iso) return ''
  const d = new Date(iso)
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  return `${months[d.getMonth()]} ${d.getDate()}`
}

const formatAmt = (n: number) =>
  `₦${n.toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`

export default function DocumentsListScreen({ navigation }: Props) {
  const { user } = useAuth()
  const [filter, setFilter] = useState<FilterType>('all')
  const [search, setSearch] = useState('')
  const [docs, setDocs] = useState<DocRow[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async (isRefresh = false) => {
    if (!user) return
    if (isRefresh) setRefreshing(true)
    const typeFilter = filter === 'all' ? undefined : filter
    const { data } = await getDocuments(user.id, { type: typeFilter })
    setDocs((data as any[] ?? []) as DocRow[])
    if (isRefresh) setRefreshing(false)
    else setLoading(false)
  }, [user, filter])

  useEffect(() => { load() }, [load])

  const filtered = search.trim()
    ? docs.filter(d =>
        d.document_number.toLowerCase().includes(search.toLowerCase()) ||
        d.recipient?.name?.toLowerCase().includes(search.toLowerCase())
      )
    : docs

  const renderItem = ({ item }: { item: DocRow }) => {
    const accent = TYPE_ACCENT[item.document_type]
    const faint  = TYPE_FAINT[item.document_type]
    const sc     = STATUS_CONFIG[item.status] ?? STATUS_CONFIG.draft

    return (
      <TouchableOpacity
        style={s.row}
        activeOpacity={0.7}
        onPress={() => navigation.navigate('DocumentDetail', { documentId: item.id })}
      >
        <View style={[s.iconBox, { backgroundColor: faint }]}>
          <Text style={{ fontSize: 16 }}>{TYPE_ICON[item.document_type]}</Text>
        </View>

        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={s.docNum}>{item.document_number}</Text>
            <View style={[s.badge, { backgroundColor: sc.bg }]}>
              <Text style={[s.badgeText, { color: sc.text }]}>{sc.label}</Text>
            </View>
          </View>
          <Text style={s.recipient} numberOfLines={1}>
            {item.recipient?.name ?? 'No recipient'}
          </Text>
        </View>

        <View style={{ alignItems: 'flex-end', gap: 2 }}>
          <Text style={[s.amount, { color: accent }]}>{formatAmt(item.total_amount)}</Text>
          <Text style={s.date}>{formatDate(item.issue_date)}</Text>
        </View>

        <Text style={s.chevron}>›</Text>
      </TouchableOpacity>
    )
  }

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      {/* Header */}
      <View style={s.header}>
        <Text style={s.title}>Documents</Text>
        <TouchableOpacity
          style={s.newBtn}
          onPress={() => (navigation as any).getParent()?.getParent()?.navigate('CreateFlow', {
            screen: 'TemplatePicker',
            params: { documentType: 'invoice' },
          })}
        >
          <Text style={s.newBtnText}>+ New</Text>
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={s.searchWrap}>
        <View style={s.searchRow}>
          <Text style={s.searchIcon}>🔍</Text>
          <TextInput
            style={s.searchInput}
            placeholder="Search by number or client…"
            placeholderTextColor="#94A3B8"
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
            autoCorrect={false}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')} style={{ padding: 4 }}>
              <Text style={{ color: '#94A3B8', fontSize: 14 }}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Filter tabs */}
      <View style={s.tabsRow}>
        {FILTERS.map(f => (
          <TouchableOpacity
            key={f.key}
            style={[s.tab, filter === f.key && s.tabActive]}
            onPress={() => setFilter(f.key)}
          >
            <Text style={[s.tabText, filter === f.key && s.tabTextActive]}>{f.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator color="#4F46E5" style={{ flex: 1 }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor="#4F46E5" />
          }
          contentContainerStyle={filtered.length === 0 ? s.emptyContainer : s.listContent}
          ListEmptyComponent={
            <View style={s.empty}>
              <Text style={s.emptyIcon}>📄</Text>
              <Text style={s.emptyTitle}>
                {search ? 'No results found' : filter === 'all' ? 'No documents yet' : `No ${filter}s yet`}
              </Text>
              <Text style={s.emptySub}>
                {search
                  ? 'Try a different search term'
                  : 'Tap + New to create your first document'}
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  )
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  title: { fontSize: 22, fontWeight: '700', color: '#0F172A' },
  newBtn: {
    backgroundColor: '#4F46E5',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
  },
  newBtnText: { fontSize: 13, fontWeight: '600', color: '#FFFFFF' },
  searchWrap: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingBottom: 10,
    paddingTop: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    height: 40,
    gap: 8,
  },
  searchIcon: { fontSize: 13 },
  searchInput: { flex: 1, fontSize: 14, color: '#0F172A' },
  tabsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  tab: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  tabActive: { backgroundColor: '#EEF2FF', borderColor: '#4F46E5' },
  tabText: { fontSize: 12, fontWeight: '500', color: '#64748B' },
  tabTextActive: { color: '#4F46E5', fontWeight: '600' },
  listContent: { padding: 16, gap: 8 },
  emptyContainer: { flex: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docNum: { fontSize: 13, fontWeight: '600', color: '#0F172A' },
  badge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  badgeText: { fontSize: 10, fontWeight: '600' },
  recipient: { fontSize: 12, color: '#64748B' },
  amount: { fontSize: 13, fontWeight: '700' },
  date: { fontSize: 11, color: '#94A3B8' },
  chevron: { fontSize: 18, color: '#CBD5E1' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 8 },
  emptyIcon: { fontSize: 40, marginBottom: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '600', color: '#374151' },
  emptySub: { fontSize: 13, color: '#94A3B8', textAlign: 'center', paddingHorizontal: 40 },
})
