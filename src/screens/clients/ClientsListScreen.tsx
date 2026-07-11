import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  RefreshControl,
  ListRenderItem,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { Search, X, Users, Plus } from 'lucide-react-native'
import { useAuth } from '../../hooks/useAuth'
import { getClients } from '../../services/clients'
import { ClientsStackParams } from '../../navigation/types'
import Loader from '../../components/Loader'

const PAGE_SIZE = 10

type Props = {
  navigation: NativeStackNavigationProp<ClientsStackParams, 'ClientsList'>
}

interface Client {
  id: string
  name: string
  email: string | null
  docCount: number
  docTypes: string[]
  colorIndex: number
}

const AVATAR_COLORS = [
  { bg: '#EEF2FF', text: '#4338CA' },
  { bg: '#FFFBEB', text: '#92400E' },
  { bg: '#ECFDF5', text: '#065F46' },
  { bg: '#FEE2E2', text: '#991B1B' },
  { bg: '#FDF4FF', text: '#7E22CE' },
]

const getInitials = (name: string) =>
  name
    .split(' ')
    .slice(0, 2)
    .map(w => w[0])
    .join('')
    .toUpperCase()

// Deterministic color per name
const colorFor = (name: string) => {
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) & 0xffffffff
  return Math.abs(hash) % AVATAR_COLORS.length
}

const docTypeLabel = (types: string[]) => {
  const unique = [...new Set(types)]
  const counts: string[] = []
  const total = types.length
  if (unique.length === 1) {
    const t = unique[0]
    counts.push(`${total} ${t}${total !== 1 ? 's' : ''}`)
  } else {
    counts.push(`${total} document${total !== 1 ? 's' : ''}`)
  }
  return counts.join(', ')
}

export default function ClientsListScreen({ navigation }: Props) {
  const { user } = useAuth()
  const [clients, setClients] = useState<Client[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const pageRef = useRef(0)

  const loadPage = useCallback(async (pageIndex: number, replace: boolean, searchTerm: string) => {
    if (!user) return
    const from = pageIndex * PAGE_SIZE
    const to = from + PAGE_SIZE - 1
    const { data } = await getClients(user.id, { range: { from, to }, search: searchTerm.trim() || undefined })
    if (!data) return

    const rows = data.map(c => ({
      id: c.id,
      name: c.name,
      email: c.email,
      docCount: c.docCount,
      docTypes: c.docTypes,
      colorIndex: colorFor(c.name),
    }))
    setClients(prev => (replace ? rows : [...prev, ...rows]))
    setHasMore(rows.length === PAGE_SIZE)
    pageRef.current = pageIndex
  }, [user])

  // Debounced: reset to page 0 whenever the search term changes.
  useEffect(() => {
    setLoading(true)
    const timeout = setTimeout(() => {
      loadPage(0, true, search).finally(() => setLoading(false))
    }, search ? 300 : 0)
    return () => clearTimeout(timeout)
  }, [loadPage, search])

  const onRefresh = useCallback(async () => {
    setRefreshing(true)
    await loadPage(0, true, search)
    setRefreshing(false)
  }, [loadPage, search])

  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore) return
    setLoadingMore(true)
    await loadPage(pageRef.current + 1, false, search)
    setLoadingMore(false)
  }, [loadPage, loadingMore, hasMore, search])

  const renderItem: ListRenderItem<Client> = ({ item }) => {
    const palette = AVATAR_COLORS[item.colorIndex]
    return (
      <TouchableOpacity
        style={s.row}
        activeOpacity={0.7}
        onPress={() => navigation.navigate('ClientDetail', { clientId: item.id })}
      >
        <View style={[s.avatar, { backgroundColor: palette.bg }]}>
          <Text style={[s.avatarText, { color: palette.text }]}>{getInitials(item.name)}</Text>
        </View>
        <View style={s.meta}>
          <Text style={s.clientName} numberOfLines={1}>{item.name}</Text>
          <Text style={s.clientSub}>{docTypeLabel(item.docTypes)}</Text>
        </View>
        <Text style={s.chevron}>›</Text>
      </TouchableOpacity>
    )
  }

  return (
    <SafeAreaView style={s.safe}>
      {/* Header */}
      <View style={s.header}>
        <Text style={s.title}>Clients</Text>
        <TouchableOpacity onPress={() => navigation.navigate('ClientForm', {})} style={s.addBtn}>
          <Plus size={18} color="#4F46E5" />
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={s.searchWrap}>
        <Search size={14} color="#94A3B8" />
        <TextInput
          style={s.searchInput}
          placeholder="Search clients…"
          placeholderTextColor="#94A3B8"
          value={search}
          onChangeText={setSearch}
          autoCorrect={false}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <X size={14} color="#94A3B8" />
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <Loader style={s.loaderBox} />
      ) : (
        <FlatList
          data={clients}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#4F46E5" />}
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            loadingMore ? <Loader size={0.35} style={s.footerLoaderBox} /> : null
          }
          ListEmptyComponent={
            <View style={s.empty}>
              <Users size={40} color="#CBD5E1" />
              <Text style={s.emptyTitle}>
                {search ? 'No clients match your search' : 'No clients yet'}
              </Text>
              <Text style={s.emptySub}>
                {search ? 'Try a different name' : 'Clients appear here once you create documents'}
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
  loaderBox: { flex: 1, marginTop: 48 },
  footerLoaderBox: { paddingVertical: 16 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  title: { fontSize: 17, fontWeight: '700', color: '#0F172A', letterSpacing: -0.3 },
  addBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: '#0F172A' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 12, fontWeight: '700' },
  meta: { flex: 1, minWidth: 0 },
  clientName: { fontSize: 14, fontWeight: '600', color: '#0F172A' },
  clientSub: { fontSize: 12, color: '#64748B', marginTop: 1 },
  chevron: { fontSize: 20, color: '#CBD5E1' },
  empty: { alignItems: 'center', paddingVertical: 56, gap: 8 },
  emptyTitle: { fontSize: 15, fontWeight: '600', color: '#0F172A' },
  emptySub: { fontSize: 13, color: '#94A3B8', textAlign: 'center', paddingHorizontal: 32 },
})
