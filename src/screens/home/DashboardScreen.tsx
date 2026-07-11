import React, { useCallback, useEffect, useState } from 'react'
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'
import { Sun, Sunset, Moon, ClipboardList, FileText, FileWarning, LucideIcon } from 'lucide-react-native'
import { useAuth } from '../../hooks/useAuth'
import { getRecentDocuments, getMonthlyStats } from '../../services/documents'
import { getProfile } from '../../services/profile'
import { symbolFor } from '../../constants/currencies'
import { DocumentType, DocumentStatus, UserProfile } from '../../types/database'
import Loader from '../../components/Loader'
import { getDisplayStatus, getStatusBadge } from '../../utils/documentStatus'
import { useDateFormat } from '../../hooks/useDateFormat'
import { navigateToDocumentDetail } from '../../navigation/navigationHelpers'
import { NavigationProp } from '@react-navigation/native'
import { MainTabParams } from '../../navigation/types'

// ── Types ─────────────────────────────────────────────────────

interface RecentDoc {
  id: string
  document_number: string
  document_type: DocumentType
  status: DocumentStatus
  total_amount: number
  currency: string
  issue_date: string
  due_date?: string | null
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
  if (h < 12) return { text: 'Good morning', Icon: Sun, color: '#F59E0B', bg: '#FEF3C7' }
  if (h < 17) return { text: 'Good afternoon', Icon: Sunset, color: '#F97316', bg: '#FFEDD5' }
  return { text: 'Good evening', Icon: Moon, color: '#6366F1', bg: '#EEF2FF' }
}

const formatAmount = (n: number, currency?: string | null) => {
  const symbol = symbolFor(currency)
  if (n >= 1_000_000) return `${symbol}${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${symbol}${(n / 1_000).toFixed(0)}k`
  return `${symbol}${n.toLocaleString()}`
}

const formatDocAmount = (n: number, currency?: string | null) =>
  `${symbolFor(currency)}${n.toLocaleString('en-NG')}`

const getInitials = (name: string) =>
  name
    .split(' ')
    .slice(0, 2)
    .map(w => w[0])
    .join('')
    .toUpperCase()

const receiptIcon = require('../../assets/receipt.jpeg')

const getDocIcon = (type: DocumentType, displayStatus: ReturnType<typeof getDisplayStatus>) => {
  if (displayStatus === 'overdue') return { bg: '#FEE2E2', Icon: FileWarning as LucideIcon | null, image: null as any }
  if (type === 'estimate')  return { bg: '#FFFBEB', Icon: ClipboardList as LucideIcon | null, image: null as any }
  if (type === 'receipt')   return { bg: '#ECFDF5', Icon: null as LucideIcon | null, image: receiptIcon }
  return { bg: '#EEF2FF', Icon: FileText as LucideIcon | null, image: null as any }
}

const QUICK_CREATE: { type: DocumentType; label: string; Icon: LucideIcon | null; image: any; color: string }[] = [
  { type: 'estimate', label: 'Estimate', Icon: ClipboardList, image: null, color: '#92400E' },
  { type: 'invoice',  label: 'Invoice',  Icon: FileText, image: null, color: '#10B981' },
  { type: 'receipt',  label: 'Receipt',  Icon: null, image: receiptIcon, color: '#F59E0B' },
]

// ── Component ─────────────────────────────────────────────────

export default function DashboardScreen() {
  const { user } = useAuth()
  const navigation = useNavigation<NavigationProp<MainTabParams>>()
  const { formatDate } = useDateFormat()

  const [stats, setStats] = useState<Stats>({ invoiceCount: 0, paidCount: 0, revenue: 0 })
  const [recent, setRecent] = useState<RecentDoc[]>([])
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [avatarLoadFailed, setAvatarLoadFailed] = useState(false)

  const firstName = user?.user_metadata?.full_name?.split(' ')[0]
    ?? user?.email?.split('@')[0]
    ?? 'there'

  const initials = getInitials(user?.user_metadata?.full_name ?? user?.email ?? 'U')
  const avatarUrl = user?.user_metadata?.avatar_url ?? null
  const greetingInfo = greeting()

  const load = useCallback(async () => {
    if (!user) return
    const [statsRes, recentRes] = await Promise.all([
      getMonthlyStats(user.id),
      getRecentDocuments(user.id, 5),
    ])
    const profileRes = await getProfile(user.id)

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

    if (profileRes.data) {
      setProfile(profileRes.data as unknown as UserProfile)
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

  const openDocument = (documentId: string) => {
    navigateToDocumentDetail(navigation, documentId)
  }

  if (loading) {
    return (
      <SafeAreaView style={s.safe}>
        <Loader style={{ flex: 1 }} />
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
          <View style={s.greetRow}>
            <View style={[s.greetIconWrap, { backgroundColor: greetingInfo.bg }]}>
              <greetingInfo.Icon size={16} color={greetingInfo.color} />
            </View>
            <View>
              <Text style={s.greet}>{greetingInfo.text},</Text>
              <Text style={s.name}>{firstName}</Text>
            </View>
          </View>
          {avatarUrl && !avatarLoadFailed ? (
            <Image
              source={{ uri: avatarUrl }}
              style={s.avatar}
              resizeMode="cover"
              onError={() => setAvatarLoadFailed(true)}
            />
          ) : (
            <View style={s.avatar}>
              <Text style={s.avatarText}>{initials}</Text>
            </View>
          )}
        </View>

        {/* Stats */}
        <View style={s.section}>
          <Text style={s.sectionLabel}>THIS MONTH</Text>
          <View style={s.statsRow}>
            <StatCard label="Invoices" value={String(stats.invoiceCount)} />
            <StatCard label="Paid" value={String(stats.paidCount)} color="#10B981" />
            <StatCard label="Revenue" value={formatAmount(stats.revenue, profile?.currency)} color="#4F46E5" />
          </View>
        </View>

        {/* Quick create */}
        <View style={s.section}>
          <Text style={s.sectionLabel}>QUICK CREATE</Text>
          <View style={s.quickRow}>
            {QUICK_CREATE.map(q => (
              <TouchableOpacity key={q.type} style={s.quickCard} onPress={() => startCreate(q.type)} activeOpacity={0.7}>
                {q.image ? (
                  <Image source={q.image} style={s.quickImage} resizeMode="contain" />
                ) : (
                  q.Icon && <q.Icon size={22} color={q.color} />
                )}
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
            <FileText size={40} color="#CBD5E1" />
            <Text style={s.emptyTitle}>No documents yet</Text>
            <Text style={s.emptySub}>Tap + to create your first document</Text>
          </View>
        ) : (
          <>
            {recent.map(doc => {
              const badge = getStatusBadge(doc)
              const icon = getDocIcon(doc.document_type, getDisplayStatus(doc))
              const clientName = doc.recipient?.name ?? '—'
              return (
                <TouchableOpacity
                  key={doc.id}
                  style={s.docRow}
                  activeOpacity={0.7}
                  onPress={() => openDocument(doc.id)}
                >
                  <View style={[s.docIcon, { backgroundColor: icon.bg }]}>
                    {icon.image ? (
                      <Image source={icon.image} style={s.docIconImage} resizeMode="contain" />
                    ) : (
                      icon.Icon && <icon.Icon size={16} color="#334155" />
                    )}
                  </View>
                  <View style={s.docMeta}>
                    <Text style={s.docTitle} numberOfLines={1}>
                      {doc.document_number} · {clientName}
                    </Text>
                    <Text style={s.docSub}>
                      {formatDate(doc.issue_date)} · {formatDocAmount(doc.total_amount, doc.currency)}
                    </Text>
                  </View>
                  <View style={[s.badge, { backgroundColor: badge.bg }]}>
                    <Text style={[s.badgeText, { color: badge.text }]}>{badge.label}</Text>
                  </View>
                </TouchableOpacity>
              )
            })}
            <TouchableOpacity
              style={s.viewAll}
              onPress={() => navigation.navigate('DocumentsTab', { screen: 'DocumentsList' })}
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
  greetRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  greetIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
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
  quickImage: { width: 26, height: 26 },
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
  docIconImage: { width: 20, height: 20 },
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
  emptyTitle: { fontSize: 15, fontWeight: '600', color: '#0F172A' },
  emptySub: { fontSize: 13, color: '#94A3B8' },
})
