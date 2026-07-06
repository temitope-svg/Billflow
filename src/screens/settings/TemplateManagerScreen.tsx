import React, { useEffect, useState } from 'react'
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { ChevronLeft, ImageOff } from 'lucide-react-native'
import { SettingsStackParams } from '../../navigation/types'
import { getTemplates } from '../../services/documents'
import { Template, DocumentType, StyleTag } from '../../types/database'

type Props = {
  navigation: NativeStackNavigationProp<SettingsStackParams, 'TemplateManager'>
}

const DEFAULT_ACCENT = '#4F46E5'

const STYLE_TAG_LABEL: Record<StyleTag, string> = {
  minimal: 'Minimal',
  bold: 'Bold',
  classic: 'Classic',
}

const STYLE_TAG_COLORS: Record<StyleTag, { bg: string; fg: string }> = {
  minimal: { bg: '#EEF2FF', fg: '#3730A3' },
  bold: { bg: '#D3F4E4', fg: '#0E6E58' },
  classic: { bg: '#F3E9CE', fg: '#A67C3D' },
}

const TYPE_TABS: { key: DocumentType; label: string }[] = [
  { key: 'invoice',  label: 'Invoices' },
  { key: 'estimate', label: 'Estimates' },
  { key: 'receipt',  label: 'Receipts' },
]

const getAccent = (template: Template): string => {
  const config = template.layout_config as { accentColor?: string } | null
  return config?.accentColor ?? DEFAULT_ACCENT
}

function TemplateCard({ template }: { template: Template }) {
  const [loadState, setLoadState] = useState<'loading' | 'loaded' | 'error'>('loading')
  const accent = getAccent(template)
  const tag = template.style_tag ? STYLE_TAG_COLORS[template.style_tag] : null

  return (
    <View style={s.card}>
      <View style={s.preview}>
        {template.thumbnail_url && loadState !== 'error' ? (
          <Image
            source={{ uri: template.thumbnail_url }}
            style={s.previewImage}
            resizeMode="cover"
            onLoadEnd={() => setLoadState('loaded')}
            onError={() => setLoadState('error')}
          />
        ) : (
          <View style={s.previewFallback}>
            <ImageOff size={22} color="#94A3B8" />
          </View>
        )}
        {loadState === 'loading' && template.thumbnail_url && (
          <View style={s.previewLoading}>
            <ActivityIndicator color={accent} />
          </View>
        )}
        {template.is_active && (
          <View style={[s.activeBadge, { backgroundColor: accent }]}>
            <Text style={s.activeBadgeText}>Active</Text>
          </View>
        )}
      </View>
      <View style={s.cardFoot}>
        <Text style={s.cardName} numberOfLines={1}>{template.name}</Text>
        {tag && (
          <View style={[s.tagPill, { backgroundColor: tag.bg }]}>
            <Text style={[s.tagPillText, { color: tag.fg }]}>{STYLE_TAG_LABEL[template.style_tag!]}</Text>
          </View>
        )}
      </View>
    </View>
  )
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
          <ChevronLeft size={22} color="#64748B" />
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
              <TemplateCard key={t.id} template={t} />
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

const CARD_W = '48%'
// A4 aspect ratio (210mm × 297mm)
const A4_RATIO = 210 / 297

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
  tabs: {
    flexDirection: 'row',
    alignItems: 'center',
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
  preview: {
    width: '100%',
    aspectRatio: A4_RATIO,
    backgroundColor: '#F1F5F9',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  previewFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewLoading: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
  },
  activeBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  activeBadgeText: { fontSize: 9, fontWeight: '700', color: '#FFFFFF' },
  cardFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 8,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  cardName: { fontSize: 11, fontWeight: '600', color: '#374151', flex: 1, marginRight: 6 },
  tagPill: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8 },
  tagPillText: { fontSize: 9, fontWeight: '700' },
})
