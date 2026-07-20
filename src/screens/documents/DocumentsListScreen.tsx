import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  View,
  Text,
  Image,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  RefreshControl,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { Search, X, FileText, ClipboardList, Globe, Lock, LucideIcon } from 'lucide-react-native'
import { DocumentsStackParams } from '../../navigation/types'
import { useAuth } from '../../hooks/useAuth'
import { getDocuments } from '../../services/documents'
import { symbolFor } from '../../constants/currencies'
import { DocumentType } from '../../types/database'
import Loader from '../../components/Loader'
import { getStatusBadge } from '../../utils/documentStatus'
import { useDateFormat } from '../../hooks/useDateFormat'

const PAGE_SIZE = 10
// When searching, results must be found across everything the user has, not
// just the current page — so search runs its own wider, capped fetch instead
// of filtering the paginated feed.
const SEARCH_CAP = 200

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
  currency: string | null
  issue_date: string | null
  due_date?: string | null
  is_public?: boolean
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

const receiptIcon = require('../../assets/receipt.jpeg')

const TYPE_ICON: Record<DocumentType, LucideIcon | null> = {
  estimate: ClipboardList,
  invoice:  FileText,
  receipt:  null,
}

const FILTERS: { key: FilterType; label: string }[] = [
  { key: 'all',      label: 'All' },
  { key: 'estimate', label: 'Estimates' },
  { key: 'invoice',  label: 'Invoices' },
  { key: 'receipt',  label: 'Receipts' },
]

const formatAmt = (n: number, currency?: string | null) =>
  `${symbolFor(currency)}${n.toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`

export default function DocumentsListScreen({ navigation }: Props) {
  const { user } = useAuth()
  const { formatDate } = useDateFormat()
  const [filter, setFilter] = useState<FilterType>('all')
  const [search, setSearch] = useState('')
  const [docs, setDocs] = useState<DocRow[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const pageRef = useRef(0)

  const [searchResults, setSearchResults] = useState<DocRow[] | null>(null)
  const [searching, setSearching] = useState(false)

  const loadPage = useCallback(async (pageIndex: number, replace: boolean) => {
    if (!user) return
    const typeFilter = filter === 'all' ? undefined : filter
    const from = pageIndex * PAGE_SIZE
    const to = from + PAGE_SIZE - 1
    const { data } = await getDocuments(user.id, { type: typeFilter }, { from, to })
    const rows = (data as any[] ?? []) as DocRow[]
    setDocs(prev => (replace ? rows : [...prev, ...rows]))
    setHasMore(rows.length === PAGE_SIZE)
    pageRef.current = pageIndex
  }, [user, filter])

  useEffect(() => {
    setLoading(true)
    loadPage(0, true).finally(() => setLoading(false))
  }, [loadPage])

  const onRefresh = useCallback(async () => {
    setRefreshing(true)
    await loadPage(0, true)
    setRefreshing(false)
  }, [loadPage])

  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore || searchResults !== null) return
    setLoadingMore(true)
    await loadPage(pageRef.current + 1, false)
    setLoadingMore(false)
  }, [loadPage, loadingMore, hasMore, searchResults])

  // Search runs its own wider fetch so results aren't limited to whatever
  // page has loaded so far, then filters by number or client name.
  useEffect(() => {
    if (!user) return
    const term = search.trim()
    if (!term) { setSearchResults(null); return }
    setSearching(true)
    const timeout = setTimeout(async () => {
      const typeFilter = filter === 'all' ? undefined : filter
      const { data } = await getDocuments(user.id, { type: typeFilter }, { from: 0, to: SEARCH_CAP - 1 })
      const rows = (data as any[] ?? []) as DocRow[]
      const lower = term.toLowerCase()
      setSearchResults(rows.filter(d =>
        d.document_number.toLowerCase().includes(lower) ||
        d.recipient?.name?.toLowerCase().includes(lower)
      ))
      setSearching(false)
    }, 300)
    return () => clearTimeout(timeout)
  }, [search, user, filter])

  const filtered = searchResults ?? docs

  const renderItem = ({ item }: { item: DocRow }) => {
    const accent = TYPE_ACCENT[item.document_type]
    const faint  = TYPE_FAINT[item.document_type]
    const sc = getStatusBadge({
      document_type: item.document_type,
      status: item.status as any,
      due_date: item.due_date,
    })
    const TypeIcon = TYPE_ICON[item.document_type]

    return (
      <TouchableOpacity
        style={s.row}
        activeOpacity={0.7}
        onPress={() => navigation.navigate('DocumentDetail', { documentId: item.id })}
      >
        <View style={[s.iconBox, { backgroundColor: faint }]}>
          {item.document_type === 'receipt' ? (
            <Image source={receiptIcon} style={s.iconImage} resizeMode="contain" />
          ) : (
            TypeIcon && <TypeIcon size={16} color={accent} />
          )}
        </View>

        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={s.docNum}>{item.document_number}</Text>
            <View style={[s.badge, { backgroundColor: sc.bg }]}>
              <Text style={[s.badgeText, { color: sc.text }]}>{sc.label}</Text>
            </View>
            <View style={[s.visibilityBadge, { backgroundColor: item.is_public ? '#D1FAE5' : '#F1F5F9' }]}>
              {item.is_public
                ? <Globe size={9} color="#065F46" />
                : <Lock size={9} color="#94A3B8" />}
              <Text style={[s.visibilityText, { color: item.is_public ? '#065F46' : '#94A3B8' }]}>
                {item.is_public ? 'Public' : 'Private'}
              </Text>
            </View>
          </View>
          <Text style={s.recipient} numberOfLines={1}>
            {item.recipient?.name ?? 'No recipient'}
          </Text>
        </View>

        <View style={{ alignItems: 'flex-end', gap: 2 }}>
          <Text style={[s.amount, { color: accent }]}>{formatAmt(item.total_amount, item.currency)}</Text>
          <Text style={s.date}>{formatDate(item.issue_date, '')}</Text>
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
          <Search size={13} color="#94A3B8" />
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
              <X size={14} color="#94A3B8" />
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
        <Loader style={{ flex: 1 }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#4F46E5" />
          }
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          contentContainerStyle={filtered.length === 0 ? s.emptyContainer : s.listContent}
          ListFooterComponent={
            loadingMore ? <Loader size={0.35} style={s.footerLoaderBox} /> : null
          }
          ListEmptyComponent={
            <View style={s.empty}>
              {searching ? (
                <Loader size={0.5} />
              ) : (
                <>
                  <FileText size={40} color="#CBD5E1" />
                  <Text style={s.emptyTitle}>
                    {search ? 'No results found' : filter === 'all' ? 'No documents yet' : `No ${filter}s yet`}
                  </Text>
                  <Text style={s.emptySub}>
                    {search
                      ? 'Try a different search term'
                      : 'Tap + New to create your first document'}
                  </Text>
                </>
              )}
            </View>
          }
        />
      )}
    </SafeAreaView>
  )
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F8FAFC' },
  footerLoaderBox: { paddingVertical: 16 },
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
  iconImage: { width: 20, height: 20 },
  docNum: { fontSize: 13, fontWeight: '600', color: '#0F172A' },
  badge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  badgeText: { fontSize: 10, fontWeight: '600' },
  visibilityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  visibilityText: { fontSize: 9, fontWeight: '600' },
  recipient: { fontSize: 12, color: '#64748B' },
  amount: { fontSize: 13, fontWeight: '700' },
  date: { fontSize: 11, color: '#94A3B8' },
  chevron: { fontSize: 18, color: '#CBD5E1' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '600', color: '#374151' },
  emptySub: { fontSize: 13, color: '#94A3B8', textAlign: 'center', paddingHorizontal: 40 },
})
