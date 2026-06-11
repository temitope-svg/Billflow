import React, { useEffect, useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { RouteProp } from '@react-navigation/native'
import { CreateStackParams } from '../../navigation/types'
import { getTemplates } from '../../services/documents'
import { Template, DocumentType } from '../../types/database'

type Props = {
  navigation: NativeStackNavigationProp<CreateStackParams, 'TemplatePicker'>
  route: RouteProp<CreateStackParams, 'TemplatePicker'>
}

// ── Template visual config ────────────────────────────────────

interface Visual {
  bg: string
  accent: string
  accentFaint: string
  labelColor: string
  dark: boolean
  headerBar?: boolean
  dashed?: boolean
  hasCircle?: boolean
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

const fallbackVisual = (type: DocumentType): Visual => {
  if (type === 'estimate') return VISUALS['Indigo Clean']
  if (type === 'receipt')  return VISUALS['Fresh Green']
  return VISUALS['Indigo Clean']
}

const DOC_TYPE_LABEL: Record<DocumentType, string> = {
  estimate: 'ESTIMATE',
  invoice: 'INVOICE',
  receipt: 'RECEIPT',
}

const STYLE_FILTER_LABELS = ['All', 'Minimal', 'Bold', 'Classic'] as const

function TemplateCard({ template, selected, docType, onPress }: {
  template: Template
  selected: boolean
  docType: DocumentType
  onPress: () => void
}) {
  const v = VISUALS[template.name] ?? fallbackVisual(docType)
  const typeLabel = DOC_TYPE_LABEL[docType]

  return (
    <TouchableOpacity
      style={[c.card, selected && { borderColor: v.accent, borderWidth: 2 }]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      {/* Preview */}
      <View style={[c.preview, { backgroundColor: v.bg }]}>
        {v.headerBar ? (
          <View style={[c.headerBar, { backgroundColor: v.accent }]}>
            <Text style={c.headerBarText}>{typeLabel}</Text>
          </View>
        ) : v.hasCircle ? (
          <View style={c.circleRow}>
            <View style={[c.circle, { backgroundColor: v.accent }]}>
              <Text style={{ color: '#fff', fontSize: 8 }}>✓</Text>
            </View>
            <Text style={[c.typeTag, { color: v.labelColor }]}>{typeLabel}</Text>
          </View>
        ) : (
          <View style={c.previewTop}>
            <View style={[c.logoBox, { backgroundColor: v.dark ? v.accent : v.accent }]} />
            <Text style={[c.typeTag, { color: v.labelColor }]}>{typeLabel}</Text>
          </View>
        )}
        <View style={[c.line, { backgroundColor: v.accentFaint, width: '80%' }]} />
        <View style={[c.line, { backgroundColor: v.accentFaint, width: '60%' }]} />
        <View style={[c.divider, { backgroundColor: v.accentFaint }]} />
        <View style={[c.line, { backgroundColor: v.accentFaint }]} />
        <View style={[c.line, { backgroundColor: v.accentFaint }]} />
        {v.dashed && (
          <View style={[c.dashedLine, { borderColor: v.accentFaint }]} />
        )}
        {!v.headerBar && (
          <View style={c.previewCta}>
            <View style={[c.ctaBar, { backgroundColor: v.dark ? v.accent : v.accent, width: '50%' }]} />
          </View>
        )}
      </View>

      {/* Footer */}
      <View style={[c.cardFoot, v.dark && { backgroundColor: '#1E293B', borderTopColor: '#334155' }]}>
        <Text style={[c.cardName, v.dark && { color: v.labelColor }, selected && { color: v.accent }]} numberOfLines={1}>
          {template.name}
        </Text>
        {selected && (
          <View style={[c.check, { backgroundColor: v.accent }]}>
            <Text style={{ color: '#fff', fontSize: 8 }}>✓</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  )
}

export default function TemplatePickerScreen({ navigation, route }: Props) {
  const { documentType, parentId } = route.params
  const [templates, setTemplates] = useState<Template[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [filter, setFilter] = useState<string>('All')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getTemplates(documentType).then(({ data }) => {
      const tpls = (data as any[] | null) as Template[] | null
      if (tpls && tpls.length > 0) {
        setTemplates(tpls)
        setSelected(tpls[0].id)
      }
      setLoading(false)
    })
  }, [documentType])

  const displayed = filter === 'All'
    ? templates
    : templates.filter(t => t.style_tag?.toLowerCase() === filter.toLowerCase())

  const handleUse = () => {
    if (!selected) { Alert.alert('Select a template first'); return }
    navigation.navigate('DocumentDetails', {
      templateId: selected,
      documentType,
      parentId,
    })
  }

  const typeTitle = documentType.charAt(0).toUpperCase() + documentType.slice(1)

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      {/* Nav bar */}
      <View style={s.navBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
          <Text style={s.backArrow}>←</Text>
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.navTitle}>Choose template</Text>
          <Text style={s.navSub}>{typeTitle}</Text>
        </View>
      </View>

      {/* Filter chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.chips} contentContainerStyle={s.chipsContent}>
        {STYLE_FILTER_LABELS.map(f => (
          <TouchableOpacity key={f} style={[s.chip, f === filter && s.chipActive]} onPress={() => setFilter(f)}>
            <Text style={[s.chipText, f === filter && s.chipTextActive]}>{f}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? (
        <ActivityIndicator color="#4F46E5" style={{ flex: 1 }} />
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
        <TouchableOpacity style={s.ctaBtn} onPress={handleUse}>
          <Text style={s.ctaBtnText}>Use this template</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  )
}

const CARD_W = '48%'

const c = StyleSheet.create({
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
  check: { width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginLeft: 4 },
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
  backArrow: { fontSize: 22, color: '#64748B' },
  navTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  navSub: { fontSize: 11, color: '#64748B' },
  chips: { backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  chipsContent: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingVertical: 10 },
  chip: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, backgroundColor: '#F1F5F9', borderWidth: 1, borderColor: '#E2E8F0' },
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
