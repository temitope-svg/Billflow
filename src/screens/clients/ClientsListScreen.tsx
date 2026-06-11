import React, { useCallback, useEffect, useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  ListRenderItem,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../hooks/useAuth'

interface Client {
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

export default function ClientsListScreen() {
  const { user } = useAuth()
  const [clients, setClients] = useState<Client[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async () => {
    if (!user) return
    const { data } = await supabase
      .from('document_recipient')
      .select('name, email, document_id, documents!inner(user_id, document_type)')
      .eq('documents.user_id', user.id)
      .order('name')

    if (!data) return

    // Group by name
    const map = new Map<string, { email: string | null; types: string[] }>()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    for (const row of data as any[]) {
      const key = row.name.trim()
      const existing = map.get(key)
      const docType = row.documents?.document_type ?? 'invoice'
      if (existing) {
        existing.types.push(docType)
      } else {
        map.set(key, { email: row.email, types: [docType] })
      }
    }

    const result: Client[] = []
    map.forEach((val, name) => {
      result.push({
        name,
        email: val.email,
        docCount: val.types.length,
        docTypes: val.types,
        colorIndex: colorFor(name),
      })
    })

    setClients(result)
  }, [user])

  useEffect(() => {
    setLoading(true)
    load().finally(() => setLoading(false))
  }, [load])

  const onRefresh = useCallback(async () => {
    setRefreshing(true)
    await load()
    setRefreshing(false)
  }, [load])

  const filtered = search.trim()
    ? clients.filter(c => c.name.toLowerCase().includes(search.toLowerCase()))
    : clients

  const renderItem: ListRenderItem<Client> = ({ item }) => {
    const palette = AVATAR_COLORS[item.colorIndex]
    return (
      <TouchableOpacity style={s.row} activeOpacity={0.7}>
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
      </View>

      {/* Search */}
      <View style={s.searchWrap}>
        <Text style={s.searchIcon}>🔍</Text>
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
            <Text style={s.clearBtn}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {clients.length > 0 && (
        <View style={s.autoSavedBanner}>
          <Text style={s.autoSavedText}>AUTO-SAVED FROM DOCUMENTS</Text>
        </View>
      )}

      {loading ? (
        <ActivityIndicator color="#4F46E5" style={{ marginTop: 48 }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item.name}
          renderItem={renderItem}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#4F46E5" />}
          ListEmptyComponent={
            <View style={s.empty}>
              <Text style={s.emptyIcon}>👥</Text>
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
  searchIcon: { fontSize: 14 },
  searchInput: { flex: 1, fontSize: 14, color: '#0F172A' },
  clearBtn: { fontSize: 13, color: '#94A3B8', paddingHorizontal: 4 },
  autoSavedBanner: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  autoSavedText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.5,
  },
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
  emptyIcon: { fontSize: 40 },
  emptyTitle: { fontSize: 15, fontWeight: '600', color: '#0F172A' },
  emptySub: { fontSize: 13, color: '#94A3B8', textAlign: 'center', paddingHorizontal: 32 },
})
