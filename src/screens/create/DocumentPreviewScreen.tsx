import React, { useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Switch,
  Dimensions,
  Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { WebView } from 'react-native-webview'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { RouteProp, useFocusEffect } from '@react-navigation/native'
import { ChevronLeft, SquarePen, FileWarning, Globe, Lock } from 'lucide-react-native'
import { CreateStackParams } from '../../navigation/types'
import { getDocumentWithDetails, updateDocument, setDocumentVisibility } from '../../services/documents'
import { buildDocumentHtml } from '../../services/pdfGenerator'
import { showAlert } from '../../components/AppAlert'
import { DocumentType, DocumentWithDetails } from '../../types/database'
import Loader from '../../components/Loader'
import { useDateFormat } from '../../hooks/useDateFormat'
import { useAuth } from '../../hooks/useAuth'
import { enrichDocWithProfileLogo } from '../../utils/documentLogo'
import { SUPABASE_URL } from '../../config/env'
import { publicDocumentUrl } from '../../utils/publicSlug'

type Props = {
  navigation: NativeStackNavigationProp<CreateStackParams, 'DocumentPreview'>
  route: RouteProp<CreateStackParams, 'DocumentPreview'>
}

const TYPE_COLOR: Record<DocumentType, string> = {
  estimate: '#F59E0B',
  invoice:  '#4F46E5',
  receipt:  '#10B981',
}

// A4 at 96dpi (210mm) — the fixed width every pdf-template's HTML is authored
// against. We render it at that intrinsic size and let the WebView's own
// viewport zoom scale it down to fit the card, so what you see here is
// pixel-for-pixel the same layout as the exported PDF, not an approximation.
const PAGE_WIDTH_PX = 794

const withScaledViewport = (html: string, scale: number) => {
  const meta = `<meta name="viewport" content="width=${PAGE_WIDTH_PX}, initial-scale=${scale}, maximum-scale=${scale}, minimum-scale=${scale}, user-scalable=no">`
  return html.replace('<meta charset="utf-8">', `<meta charset="utf-8">${meta}`)
}

export default function DocumentPreviewScreen({ navigation, route }: Props) {
  const { documentId } = route.params
  const { user } = useAuth()
  const { dateFormat } = useDateFormat()
  const [doc, setDoc] = useState<DocumentWithDetails | null>(null)
  const [loading, setLoading] = useState(true)
  const [sigOn, setSigOn] = useState(false)
  const [isPublic, setIsPublic] = useState(false)
  const [saving, setSaving] = useState(false)
  const [togglingPublic, setTogglingPublic] = useState(false)

  // Runs on mount and every time this screen regains focus, so picking a new
  // template on the Template Picker screen (which just persists template_id
  // and navigates back) is reflected here without a separate mount-only effect.
  useFocusEffect(
    React.useCallback(() => {
      let cancelled = false
      const load = async () => {
        const { data } = await getDocumentWithDetails(documentId)
        if (!data || cancelled) {
          if (!cancelled) setLoading(false)
          return
        }
        let loaded = data as unknown as DocumentWithDetails
        if (user) {
          loaded = await enrichDocWithProfileLogo(loaded, user.id)
        }
        if (!cancelled) {
          setDoc(loaded)
          setSigOn(loaded.use_signature ?? false)
          setIsPublic(loaded.is_public ?? false)
          setLoading(false)
        }
      }
      setLoading(true)
      load()
      return () => { cancelled = true }
    }, [documentId, user])
  )

  const handleSigToggle = async (value: boolean) => {
    setSigOn(value)
    await updateDocument(documentId, { use_signature: value })
  }

  const handlePublicToggle = async (value: boolean) => {
    if (!doc || togglingPublic) return
    setTogglingPublic(true)
    setIsPublic(value)
    const { data, error } = await setDocumentVisibility(doc, value)
    setTogglingPublic(false)
    if (error || !data) {
      setIsPublic(!value)
      showAlert('Error', error?.message ?? 'Could not update visibility')
      return
    }
    const updated = data as unknown as DocumentWithDetails
    setDoc({ ...doc, is_public: updated.is_public, public_slug: updated.public_slug })
  }

  const handleSaveAndContinue = async () => {
    if (!doc) return
    setSaving(true)
    const nextStatus = doc.document_type === 'receipt' ? 'issued' : 'sent'
    const { error } = await updateDocument(documentId, { status: nextStatus })
    setSaving(false)
    if (error) { showAlert('Error', error.message); return }
    navigation.navigate('DocumentSaved', { documentId, documentType: doc.document_type })
  }

  if (loading || !doc) {
    return (
      <SafeAreaView style={s.safe}>
        <Loader style={{ flex: 1 }} />
      </SafeAreaView>
    )
  }

  const accent = TYPE_COLOR[doc.document_type]
  const recipient = doc.recipient
  const subtitleText = `${doc.document_number} · ${recipient?.name ?? '—'}`

  const cardWidth = Dimensions.get('window').width - 24
  const scale = cardWidth / PAGE_WIDTH_PX
  // Reflects the live Signature toggle immediately, without waiting on the
  // background updateDocument() call or a refetch.
  const rawHtml = buildDocumentHtml({ ...doc, use_signature: sigOn }, dateFormat)
  const previewHtml = rawHtml ? withScaledViewport(rawHtml, scale) : null

  const goToTemplatePicker = () => navigation.navigate('TemplatePicker', {
    documentType: doc.document_type,
    documentId: doc.id,
    currentTemplateId: doc.template_id ?? undefined,
  })

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      {/* Nav bar */}
      <View style={s.navBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 4 }}>
          <ChevronLeft size={22} color="#64748B" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.navTitle}>Preview</Text>
          <Text style={s.navSub} numberOfLines={1}>{subtitleText}</Text>
        </View>
        <TouchableOpacity onPress={() => navigation.goBack()} style={s.editLinkRow}>
          <Text style={[s.editLink, { color: accent }]}>Edit</Text>
          <SquarePen size={14} color={accent} />
        </TouchableOpacity>
      </View>

      <View style={s.pageArea}>
        {previewHtml ? (
          <View style={[s.paperCard, { width: cardWidth }]}>
            <WebView
              source={{ html: previewHtml, baseUrl: SUPABASE_URL }}
              style={{ flex: 1 }}
              originWhitelist={['*']}
              scrollEnabled
              mixedContentMode="always"
            />
          </View>
        ) : (
          <View style={s.missingTemplate}>
            <FileWarning size={28} color="#94A3B8" />
            <Text style={s.missingTemplateTitle}>No template assigned</Text>
            <Text style={s.missingTemplateSub}>Pick a template to see how this document will look</Text>
            <TouchableOpacity style={[s.missingTemplateBtn, { backgroundColor: accent }]} onPress={goToTemplatePicker}>
              <Text style={s.missingTemplateBtnText}>Choose a template</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Toolbar */}
      <View style={s.toolbar}>
        <View style={s.toolItem}>
          {isPublic ? <Globe size={12} color={accent} /> : <Lock size={12} color="#94A3B8" />}
          <Text style={s.toolLabel}>{isPublic ? 'Public' : 'Private'}</Text>
          <Switch
            value={isPublic}
            onValueChange={handlePublicToggle}
            disabled={togglingPublic}
            trackColor={{ false: '#E2E8F0', true: '#10B981' }}
            thumbColor="#FFFFFF"
            style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }}
          />
        </View>
        <View style={s.toolDivider} />
        <View style={s.toolItem}>
          <Text style={s.toolLabel}>Signature</Text>
          <Switch
            value={sigOn}
            onValueChange={handleSigToggle}
            trackColor={{ false: '#E2E8F0', true: accent }}
            thumbColor="#FFFFFF"
            style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }}
          />
          <Text style={[s.toolLabel, { color: sigOn ? accent : '#94A3B8' }]}>{sigOn ? 'On' : 'Off'}</Text>
        </View>
        <View style={s.toolDivider} />
        <TouchableOpacity style={s.toolItem} onPress={goToTemplatePicker}>
          <Text style={s.toolLabel}>Template</Text>
        </TouchableOpacity>
      </View>

      {isPublic && doc.public_slug ? (
        <View style={s.linkHint}>
          <Text style={s.linkHintText} numberOfLines={1}>
            {publicDocumentUrl(doc.public_slug)}
          </Text>
        </View>
      ) : null}

      {/* CTA */}
      <View style={s.cta}>
        <TouchableOpacity style={[s.ctaBtn, saving && { opacity: 0.6 }]} onPress={handleSaveAndContinue} disabled={saving}>
          {saving
            ? <ActivityIndicator color="#fff" />
            : <Text style={s.ctaBtnText}>Save & continue</Text>}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  )
}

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
  navTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  navSub: { fontSize: 11, color: '#64748B' },
  editLinkRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  editLink: { fontSize: 13, fontWeight: '600' },
  pageArea: { flex: 1, padding: 12, alignItems: 'center' },
  paperCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  missingTemplate: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderStyle: 'dashed',
    padding: 24,
  },
  missingTemplateTitle: { fontSize: 14, fontWeight: '600', color: '#0F172A', marginTop: 4 },
  missingTemplateSub: { fontSize: 12, color: '#94A3B8', textAlign: 'center', marginBottom: 8 },
  missingTemplateBtn: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 10 },
  missingTemplateBtnText: { fontSize: 13, fontWeight: '600', color: '#FFFFFF' },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 16,
  },
  toolItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  toolDivider: { width: 1, height: 24, backgroundColor: '#E2E8F0' },
  toolLabel: { fontSize: 11, color: '#64748B', fontWeight: '500' },
  linkHint: {
    backgroundColor: '#ECFDF5',
    borderTopWidth: 1,
    borderTopColor: '#A7F3D0',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  linkHintText: { fontSize: 10, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', color: '#065F46' },
  cta: {
    paddingHorizontal: 16,
    paddingVertical: 12,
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
