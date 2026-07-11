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
import { RouteProp } from '@react-navigation/native'
import { ChevronLeft, Check, LayoutGrid, Circle, Zap, BookOpen, ImageOff } from 'lucide-react-native'
import { CreateStackParams } from '../../navigation/types'
import { getTemplates, updateDocument } from '../../services/documents'
import { getProfile } from '../../services/profile'
import { useAuth } from '../../hooks/useAuth'
import { showAlert } from '../../components/AppAlert'
import { Template, DocumentType, StyleTag } from '../../types/database'
import { getDefaultTemplateId } from '../../utils/defaultTemplate'
import Loader from '../../components/Loader'

type Props = {
  navigation: NativeStackNavigationProp<CreateStackParams, 'TemplatePicker'>
  route: RouteProp<CreateStackParams, 'TemplatePicker'>
}

const DOC_TYPE_LABEL: Record<DocumentType, string> = {
  estimate: 'ESTIMATE',
  invoice: 'INVOICE',
  receipt: 'RECEIPT',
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

const FILTERS: { key: 'All' | StyleTag; label: string; Icon: typeof LayoutGrid }[] = [
  { key: 'All', label: 'All', Icon: LayoutGrid },
  { key: 'minimal', label: 'Minimal', Icon: Circle },
  { key: 'bold', label: 'Bold', Icon: Zap },
  { key: 'classic', label: 'Classic', Icon: BookOpen },
]

const getAccent = (template: Template): string => {
  const config = template.layout_config as { accentColor?: string } | null
  return config?.accentColor ?? DEFAULT_ACCENT
}

function TemplateCard({ template, selected, docType, onPress }: {
  template: Template
  selected: boolean
  docType: DocumentType
  onPress: () => void
}) {
  const [loadState, setLoadState] = useState<'loading' | 'loaded' | 'error'>('loading')
  const accent = getAccent(template)
  const typeLabel = DOC_TYPE_LABEL[docType]
  const tag = template.style_tag ? STYLE_TAG_COLORS[template.style_tag] : null

  return (
    <TouchableOpacity
      style={[c.card, selected && { borderColor: accent, borderWidth: 2 }]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <View style={c.preview}>
        {template.thumbnail_url && loadState !== 'error' ? (
          <Image
            source={{ uri: template.thumbnail_url }}
            style={c.previewImage}
            resizeMode="cover"
            onLoadEnd={() => setLoadState('loaded')}
            onError={() => setLoadState('error')}
          />
        ) : (
          <View style={c.previewFallback}>
            <ImageOff size={22} color="#94A3B8" />
            <Text style={c.previewFallbackText}>{typeLabel}</Text>
          </View>
        )}
        {loadState === 'loading' && template.thumbnail_url && (
          <View style={c.previewLoading}>
            <ActivityIndicator color={accent} />
          </View>
        )}
        {selected && (
          <View style={[c.checkBadge, { backgroundColor: accent }]}>
            <Check size={12} color="#FFFFFF" strokeWidth={3} />
          </View>
        )}
      </View>

      <View style={c.cardFoot}>
        <Text style={c.cardName} numberOfLines={1}>{template.name}</Text>
        {tag && (
          <View style={[c.tagPill, { backgroundColor: tag.bg }]}>
            <Text style={[c.tagPillText, { color: tag.fg }]}>{STYLE_TAG_LABEL[template.style_tag!]}</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  )
}

export default function TemplatePickerScreen({ navigation, route }: Props) {
  const { documentType, parentId, documentId, currentTemplateId, clientId } = route.params
  const { user } = useAuth()
  const [templates, setTemplates] = useState<Template[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [filter, setFilter] = useState<'All' | StyleTag>('All')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const load = async () => {
      const [{ data: tplData }, profileRes] = await Promise.all([
        getTemplates(documentType),
        user ? getProfile(user.id) : Promise.resolve({ data: null }),
      ])
      const tpls = (tplData as Template[] | null) ?? []
      if (tpls.length > 0) {
        setTemplates(tpls)
        const defaultId = getDefaultTemplateId(
          profileRes.data as any,
          documentType,
        )
        const preferred = currentTemplateId ?? defaultId
        const match = preferred && tpls.find(t => t.id === preferred)
        setSelected(match ? match.id : tpls[0].id)
      }
      setLoading(false)
    }
    load()
  }, [documentType, currentTemplateId, user])

  const displayed = filter === 'All'
    ? templates
    : templates.filter(t => t.style_tag === filter)

  const handleUse = async () => {
    if (!selected) { showAlert('Select a template first'); return }

    // Re-picking a template for a document that already exists (e.g. from
    // the Preview screen) — just persist the change and go back to it.
    if (documentId) {
      setSaving(true)
      const { error } = await updateDocument(documentId, { template_id: selected })
      setSaving(false)
      if (error) { showAlert('Error', error.message); return }
      navigation.goBack()
      return
    }

    navigation.navigate('DocumentDetails', {
      templateId: selected,
      documentType,
      parentId,
      clientId,
    })
  }

  const typeTitle = documentType.charAt(0).toUpperCase() + documentType.slice(1)

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      {/* Nav bar */}
      <View style={s.navBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
          <ChevronLeft size={22} color="#64748B" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.navTitle}>Choose template</Text>
          <Text style={s.navSub}>{typeTitle}</Text>
        </View>
      </View>

      {/* Filter chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.chips} contentContainerStyle={s.chipsContent}>
        {FILTERS.map(f => {
          const active = f.key === filter
          return (
            <TouchableOpacity key={f.key} style={[s.chip, active && s.chipActive]} onPress={() => setFilter(f.key)}>
              <f.Icon size={13} color={active ? '#4F46E5' : '#64748B'} />
              <Text style={[s.chipText, active && s.chipTextActive]}>{f.label}</Text>
            </TouchableOpacity>
          )
        })}
      </ScrollView>

      {loading ? (
        <Loader style={{ flex: 1 }} />
      ) : (
        <ScrollView contentContainerStyle={s.grid} showsVerticalScrollIndicator={false}>
          <View style={s.gridRow}>
            {displayed.map(t => (
              <TemplateCard
                key={t.id}
                template={t}
                selected={selected === t.id}
                docType={documentType}
                onPress={() => setSelected(t.id)}
              />
            ))}
            {displayed.length % 2 !== 0 && <View style={[c.card, { opacity: 0 }]} />}
          </View>
          <View style={{ height: 90 }} />
        </ScrollView>
      )}

      {/* CTA */}
      <View style={s.cta}>
        <TouchableOpacity style={[s.ctaBtn, saving && { opacity: 0.6 }]} onPress={handleUse} disabled={saving}>
          {saving
            ? <ActivityIndicator color="#fff" />
            : <Text style={s.ctaBtnText}>Use this template</Text>}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  )
}

const CARD_W = '48%'
// A4 aspect ratio (210mm × 297mm)
const A4_RATIO = 210 / 297

const c = StyleSheet.create({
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
    gap: 6,
  },
  previewFallbackText: { fontSize: 10, fontWeight: '700', color: '#94A3B8' },
  previewLoading: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
  },
  checkBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
  backBtn: { padding: 4 },
  navTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  navSub: { fontSize: 11, color: '#64748B' },
  chips: { height: 52, flexGrow: 0, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  chipsContent: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 10 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  chipActive: { backgroundColor: '#EEF2FF', borderColor: '#4F46E5' },
  chipText: { fontSize: 12, fontWeight: '500', color: '#64748B' },
  chipTextActive: { color: '#4F46E5', fontWeight: '600' },
  grid: { padding: 12 },
  gridRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between' },
  cta: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  ctaBtn: {
    backgroundColor: '#4F46E5',
    borderRadius: 12,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaBtnText: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
})
