import React, { useEffect, useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { SettingsStackParams } from '../../navigation/types'
import { getTemplates } from '../../services/documents'
import { Template, DocumentType } from '../../types/database'

type Props = {
  navigation: NativeStackNavigationProp<SettingsStackParams, 'TemplateManager'>
}

interface Visual {
  bg: string
  accent: string
  accentFaint: string
  labelColor: string
  dark: boolean
  headerBar?: boolean
  hasCircle?: boolean
  dashed?: boolean
}

const VISUALS: Record<string, Visual> = {
  'Indigo Clean':  { bg: '#EEF2FF', accent: '#4F46E5', accentFaint: '#C7D2FE', labelColor: '#3730A3', dark: false },
  'Minimal Grey':  { bg: '#F8FAFC', accent: '#64748B', accentFaint: '#E2E8F0', labelColor: '#0F172A', dark: false },
  'Bold Amber':    { bg: '#FFFBEB', accent: '#F59E0B', accentFaint: '#FDE68A', labelColor: '#92400E', dark: false, headerBar: true },
  'Fresh Teal':    { bg: '#F0FDF4', accent: '#10B981', accentFaint: '#A7F3D0', labelColor: '#065F46', dark: false },
  'Classic Mono':  { bg: '#F8FAFC', accent: '#94A3B8', accentFaint: '#E2E8F0', labelColor: '#0F172A', dark: false },
  'Dark Pro':      { bg: '#1E293B', accent: '#4F46E5', accentFaint: '#334155', labelColor: '#94A3B8', dark: true },
  'Coral Bold':    { bg: '#FFF1F2', accent: '#E11D48', accentFaint: '#FECDD3', labelColor: '#9F1239', dark: false, headerBar: true },
  'Fresh Green':   { bg: '#ECFDF5', accent: '#10B981', accentFaint: '#A7F3D0', labelColor: '#065F46', dark: false, hasCircle: true },
  'Warm Amber':    { bg: '#FFFBEB', accent: '#F59E0B', accentFaint: '#FDE68A', labelColor: '#92400E', dark: false },
  'Paper Slip':    { bg: '#F8FAFC', accent: '#CBD5E1', accentFaint: '#E2E8F0', labelColor: '#0F172A', dark: false, dashed: true },
}

const fallback: Visual = { bg: '#EEF2FF', accent: '#4F46E5', accentFaint: '#C7D2FE', labelColor: '#3730A3', dark: false }

const TYPE_TABS: { key: DocumentType; label: string }[] = [
  { key: 'invoice',  label: 'Invoices' },
  { key: 'estimate', label: 'Estimates' },
  { key: 'receipt',  label: 'Receipts' },
]

const TYPE_LABEL: Record<DocumentType, string> = {
  estimate: 'ESTIMATE',
  invoice:  'INVOICE',
  receipt:  'RECEIPT',
}

export default function TemplateManagerScreen({ navigation }: Props) {
  const [activeType, setActiveType] = useState<DocumentType>('invoice')
  const [templates, setTemplates] = useState<Template[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    getTemplates(activeType).then(({ data }) => {
      setTemplates((data as any[] | null) as Template[] ?? [])
      setLoading(false)
    })
  }, [activeType])

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.navBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 4 }}>
          <Text style={s.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={s.navTitle}>Templates</Text>
        <View style={{ width: 28 }} />
      </View>

      {/* Tabs */}
      <View style={s.tabs}>
        {TYPE_TABS.map(t => (
          <TouchableOpacity
            key={t.key}
            style={[s.tab, activeType === t.key && s.tabActive]}
            onPress={() => setActiveType(t.key)}
          >
            <Text style={[s.tabText, activeType === t.key && s.tabTextActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator color="#4F46E5" style={{ flex: 1 }} />
      ) : (
        <ScrollView contentContainerStyle={s.grid} showsVerticalScrollIndicator={false}>
          <View style={s.gridRow}>
            {templates.map(t => (
              <TemplateCard key={t.id} template={t} docType={activeType} />
            ))}
            {templates.length % 2 !== 0 && (
              <View style={[s.card, { opacity: 0 }]} />
            )}
          </View>
          {templates.length === 0 && (
            <View style={s.empty}>
              <Text style={s.emptyText}>No templates available</Text>
            </View>
          )}
          <View style={{ height: 40 }} />
        </ScrollView>
      )}
    </SafeAreaView>
  )
}

function TemplateCard({ template, docType }: { template: Template; docType: DocumentType }) {
  const v = VISUALS[template.name] ?? fallback
  const typeLabel = TYPE_LABEL[docType]

  return (
    <View style={s.card}>
      <View style={[s.preview, { backgroundColor: v.bg }]}>
        {v.headerBar ? (
          <View style={[s.headerBar, { backgroundColor: v.accent }]}>
            <Text style={s.headerBarText}>{typeLabel}</Text>
          </View>
        ) : v.hasCircle ? (
          <View style={s.circleRow}>
            <View style={[s.circle, { backgroundColor: v.accent }]}>
              <Text style={{ color: '#fff', fontSize: 8 }}>✓</Text>
            </View>
            <Text style={[s.typeTag, { color: v.labelColor }]}>{typeLabel}</Text>
          </View>
        ) : (
          <View style={s.previewTop}>
            <View style={[s.logoBox, { backgroundColor: v.accent }]} />
            <Text style={[s.typeTag, { color: v.labelColor }]}>{typeLabel}</Text>
          </View>
        )}
        <View style={[s.line, { backgroundColor: v.accentFaint, width: '80%' }]} />
        <View style={[s.line, { backgroundColor: v.accentFaint, width: '60%' }]} />
        <View style={[s.divider, { backgroundColor: v.accentFaint }]} />
        <View style={[s.line, { backgroundColor: v.accentFaint }]} />
        <View style={[s.line, { backgroundColor: v.accentFaint }]} />
        {v.dashed && <View style={[s.dashedLine, { borderColor: v.accentFaint }]} />}
        {!v.headerBar && (
          <View style={s.previewCta}>
            <View style={[s.ctaBar, { backgroundColor: v.accent, width: '50%' }]} />
          </View>
        )}
      </View>
      <View style={[s.cardFoot, v.dark && { backgroundColor: '#1E293B', borderTopColor: '#334155' }]}>
        <Text style={[s.cardName, v.dark && { color: '#94A3B8' }]} numberOfLines={1}>
          {template.name}
        </Text>
        {template.is_active && (
          <View style={[s.activeDot, { backgroundColor: v.accent }]} />
        )}
      </View>
    </View>
  )
}

const CARD_W = '48%'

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
  backArrow: { fontSize: 22, color: '#64748B' },
  navTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  tabs: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  tab: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  tabActive: { backgroundColor: '#EEF2FF', borderColor: '#4F46E5' },
  tabText: { fontSize: 12, fontWeight: '500', color: '#64748B' },
  tabTextActive: { color: '#4F46E5', fontWeight: '600' },
  grid: { padding: 12 },
  gridRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between' },
  empty: { paddingTop: 60, alignItems: 'center' },
  emptyText: { color: '#94A3B8', fontSize: 14 },
  card: {
    width: CARD_W,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  preview: { padding: 10, minHeight: 110, gap: 3 },
  previewTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  logoBox: { width: 18, height: 18, borderRadius: 4 },
  typeTag: { fontSize: 7, fontWeight: '700' },
  headerBar: { height: 14, borderRadius: 3, justifyContent: 'center', paddingHorizontal: 5, marginBottom: 5 },
  headerBarText: { color: '#fff', fontSize: 7, fontWeight: '700' },
  circleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  circle: { width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  line: { height: 3, borderRadius: 1.5 },
  divider: { height: 0.5, marginVertical: 4 },
  dashedLine: { borderTopWidth: 1, borderStyle: 'dashed', borderColor: '#CBD5E1', marginTop: 5 },
  previewCta: { alignItems: 'flex-end', marginTop: 4 },
  ctaBar: { height: 7, borderRadius: 2 },
  cardFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 8,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  cardName: { fontSize: 10, fontWeight: '500', color: '#374151', flex: 1 },
  activeDot: { width: 7, height: 7, borderRadius: 4 },
})
