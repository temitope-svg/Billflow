import React, { useCallback, useEffect, useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { useAuth } from '../../hooks/useAuth'
import { getRecentDocuments, getMonthlyStats } from '../../services/documents'
import { DocumentType, DocumentStatus } from '../../types/database'

// ── Types ─────────────────────────────────────────────────────

interface RecentDoc {
  id: string
  document_number: string
  document_type: DocumentType
  status: DocumentStatus
  total_amount: number
  currency: string
  issue_date: string
  recipient: { name: string } | null
}

interface Stats {
  invoiceCount: number
  paidCount: number
  revenue: number
}

// ── Helpers ───────────────────────────────────────────────────

const greeting = () => {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

const formatAmount = (n: number) => {
  if (n >= 1_000_000) return `₦${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `₦${(n / 1_000).toFixed(0)}k`
  return `₦${n.toLocaleString()}`
}

const formatDocAmount = (n: number) =>
  `₦${n.toLocaleString('en-NG')}`

const formatDate = (iso: string) => {
  const d = new Date(iso)
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  return `${months[d.getMonth()]} ${d.getDate()}`
}

const getInitials = (name: string) =>
  name
    .split(' ')
    .slice(0, 2)
    .map(w => w[0])
    .join('')
    .toUpperCase()

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  draft:     { label: 'Draft',     color: '#64748B', bg: '#F1F5F9' },
  sent:      { label: 'Sent',      color: '#92400E', bg: '#FEF3C7' },
  paid:      { label: 'Paid',      color: '#065F46', bg: '#D1FAE5' },
  overdue:   { label: 'Overdue',   color: '#991B1B', bg: '#FEE2E2' },
  accepted:  { label: 'Accepted',  color: '#065F46', bg: '#D1FAE5' },
  declined:  { label: 'Declined',  color: '#991B1B', bg: '#FEE2E2' },
  expired:   { label: 'Expired',   color: '#64748B', bg: '#F1F5F9' },
  cancelled: { label: 'Cancelled', color: '#64748B', bg: '#F1F5F9' },
  issued:    { label: 'Issued',    color: '#065F46', bg: '#D1FAE5' },
}

const getDocIcon = (type: DocumentType, status: DocumentStatus) => {
  if (status === 'overdue') return { bg: '#FEE2E2', symbol: '🧾' }
  if (type === 'estimate')  return { bg: '#FFFBEB', symbol: '📋' }
  if (type === 'receipt')   return { bg: '#ECFDF5', symbol: '✅' }
  return { bg: '#EEF2FF', symbol: '🧾' }
}

const QUICK_CREATE: { type: DocumentType; label: string; symbol: string; color: string }[] = [
  { type: 'estimate', label: 'Estimate', symbol: '📋', color: '#92400E' },
  { type: 'invoice',  label: 'Invoice',  symbol: '🧾', color: '#10B981' },
  { type: 'receipt',  label: 'Receipt',  symbol: '✅', color: '#F59E0B' },
]

// ── Component ─────────────────────────────────────────────────

export default function DashboardScreen() {
  const { user } = useAuth()
  const navigation = useNavigation()

  const [stats, setStats] = useState<Stats>({ invoiceCount: 0, paidCount: 0, revenue: 0 })
  const [recent, setRecent] = useState<RecentDoc[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const firstName = user?.user_metadata?.full_name?.split(' ')[0]
    ?? user?.email?.split('@')[0]
    ?? 'there'

  const initials = getInitials(user?.user_metadata?.full_name ?? user?.email ?? 'U')

  const load = useCallback(async () => {
    if (!user) return
    const [statsRes, recentRes] = await Promise.all([
      getMonthlyStats(user.id),
      getRecentDocuments(user.id, 5),
    ])

    if (statsRes.data) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const rows = statsRes.data as any[]
      const invoiceCount = rows.filter(r => r.document_type === 'invoice').length
      const paidCount = rows.filter(r => r.status === 'paid').length
      const revenue = rows
        .filter(r => r.status === 'paid')
        .reduce((sum: number, r: any) => sum + (r.total_amount ?? 0), 0)
      setStats({ invoiceCount, paidCount, revenue })
    }

    if (recentRes.data) {
      setRecent(recentRes.data as unknown as RecentDoc[])
    }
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

  const startCreate = (type: DocumentType) => {
    // Traverse up: HomeStack → Tab Navigator → Root Stack
    ;(navigation.getParent() as any)?.getParent()?.navigate('CreateFlow', {
      screen: 'TemplatePicker',
      params: { documentType: type },
    })
  }

  if (loading) {
    return (
      <SafeAreaView style={s.safe}>
        <ActivityIndicator color="#4F46E5" style={{ flex: 1 }} />
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#4F46E5" />}
      >
        {/* Header */}
        <View style={s.header}>
          <View>
            <Text style={s.greet}>{greeting()},</Text>
            <Text style={s.name}>{firstName}</Text>
          </View>
          <View style={s.avatar}>
            <Text style={s.avatarText}>{initials}</Text>
          </View>
        </View>

        {/* Stats */}
        <View style={s.section}>
          <Text style={s.sectionLabel}>THIS MONTH</Text>
          <View style={s.statsRow}>
            <StatCard label="Invoices" value={String(stats.invoiceCount)} />
            <StatCard label="Paid" value={String(stats.paidCount)} color="#10B981" />
            <StatCard label="Revenue" value={formatAmount(stats.revenue)} color="#4F46E5" />
          </View>
        </View>

        {/* Quick create */}
        <View style={s.section}>
          <Text style={s.sectionLabel}>QUICK CREATE</Text>
          <View style={s.quickRow}>
            {QUICK_CREATE.map(q => (
              <TouchableOpacity key={q.type} style={s.quickCard} onPress={() => startCreate(q.type)} activeOpacity={0.7}>
                <Text style={s.quickSymbol}>{q.symbol}</Text>
                <Text style={s.quickLabel}>{q.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Recent documents */}
        <View style={s.section}>
          <Text style={s.sectionLabel}>RECENT DOCUMENTS</Text>
        </View>

        {recent.length === 0 ? (
          <View style={s.empty}>
            <Text style={s.emptyIcon}>📄</Text>
            <Text style={s.emptyTitle}>No documents yet</Text>
            <Text style={s.emptySub}>Tap + to create your first document</Text>
          </View>
        ) : (
          <>
            {recent.map(doc => {
              const badge = STATUS_CONFIG[doc.status] ?? STATUS_CONFIG.draft
              const icon = getDocIcon(doc.document_type, doc.status)
              const clientName = doc.recipient?.name ?? '—'
              return (
                <TouchableOpacity key={doc.id} style={s.docRow} activeOpacity={0.7}>
                  <View style={[s.docIcon, { backgroundColor: icon.bg }]}>
                    <Text style={{ fontSize: 16 }}>{icon.symbol}</Text>
                  </View>
                  <View style={s.docMeta}>
                    <Text style={s.docTitle} numberOfLines={1}>
                      {doc.document_number} · {clientName}
                    </Text>
                    <Text style={s.docSub}>
                      {formatDate(doc.issue_date)} · {formatDocAmount(doc.total_amount)}
                    </Text>
                  </View>
                  <View style={[s.badge, { backgroundColor: badge.bg }]}>
                    <Text style={[s.badgeText, { color: badge.color }]}>{badge.label}</Text>
                  </View>
                </TouchableOpacity>
              )
            })}
            <TouchableOpacity
              style={s.viewAll}
              onPress={() => (navigation as any).navigate('DocumentsTab')}
              activeOpacity={0.7}
            >
              <Text style={s.viewAllText}>View all documents</Text>
            </TouchableOpacity>
          </>
        )}

        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  )
}

function StatCard({ label, value, color = '#0F172A' }: { label: string; value: string; color?: string }) {
  return (
    <View style={s.statCard}>
      <Text style={[s.statValue, { color }]}>{value}</Text>
      <Text style={s.statLabel}>{label}</Text>
    </View>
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
  greet: { fontSize: 11, color: '#64748B' },
  name: { fontSize: 17, fontWeight: '700', color: '#0F172A', letterSpacing: -0.3 },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 13, fontWeight: '700', color: '#4F46E5' },
  section: { paddingHorizontal: 16, paddingTop: 18, paddingBottom: 4 },
  sectionLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.6,
    marginBottom: 10,
  },
  statsRow: { flexDirection: 'row', gap: 8 },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  statValue: { fontSize: 20, fontWeight: '700', letterSpacing: -0.5 },
  statLabel: { fontSize: 10, color: '#64748B', marginTop: 2 },
  quickRow: { flexDirection: 'row', gap: 8 },
  quickCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  quickSymbol: { fontSize: 22 },
  quickLabel: { fontSize: 11, fontWeight: '600', color: '#0F172A' },
  docRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 11,
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  docIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docMeta: { flex: 1, minWidth: 0 },
  docTitle: { fontSize: 13, fontWeight: '600', color: '#0F172A' },
  docSub: { fontSize: 11, color: '#64748B', marginTop: 1 },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeText: { fontSize: 10, fontWeight: '600' },
  viewAll: {
    padding: 14,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  viewAllText: { fontSize: 13, color: '#4F46E5', fontWeight: '600' },
  empty: { alignItems: 'center', paddingVertical: 48, gap: 8 },
  emptyIcon: { fontSize: 40 },
  emptyTitle: { fontSize: 15, fontWeight: '600', color: '#0F172A' },
  emptySub: { fontSize: 13, color: '#94A3B8' },
})
