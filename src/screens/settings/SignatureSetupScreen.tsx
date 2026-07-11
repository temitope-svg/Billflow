import React, { useEffect, useRef, useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Modal,
  Image,
} from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { launchImageLibrary } from 'react-native-image-picker'
import SignatureCanvas, { SignatureViewRef } from 'react-native-signature-canvas'
import { ChevronLeft, X, PenLine, ImageUp, Undo2 } from 'lucide-react-native'
import { SettingsStackParams } from '../../navigation/types'
import { useAuth } from '../../hooks/useAuth'
import { getProfile, updateProfile } from '../../services/profile'
import { uploadSignature, deleteFile } from '../../services/storage'
import { showAlert } from '../../components/AppAlert'
import { dataUrlToArrayBuffer } from '../../utils/base64'
import { SignatureType, UserProfile } from '../../types/database'
import Loader from '../../components/Loader'

type Props = {
  navigation: NativeStackNavigationProp<SettingsStackParams, 'SignatureSetup'>
}

export default function SignatureSetupScreen({ navigation }: Props) {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [signatureUrl, setSignatureUrl] = useState<string | null>(null)
  const [signatureType, setSignatureType] = useState<SignatureType | null>(null)
  const [previewLoadFailed, setPreviewLoadFailed] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [savingDrawing, setSavingDrawing] = useState(false)
  const canvasRef = useRef<SignatureViewRef>(null)

  useEffect(() => {
    if (!user) return
    getProfile(user.id).then(({ data }) => {
      if (data) {
        const p = data as unknown as UserProfile
        setSignatureUrl(p.signature_url ?? null)
        setSignatureType(p.signature_type ?? null)
      }
      setLoading(false)
    })
  }, [user])

  const saveSignature = async (data: ArrayBuffer, contentType: string, type: SignatureType) => {
    if (!user) return
    const { url, error } = await uploadSignature(user.id, data, contentType)
    if (error) throw error
    const { error: updateError } = await updateProfile(user.id, {
      signature_url: url,
      signature_type: type,
    } as any)
    if (updateError) throw updateError
    setSignatureUrl(url)
    setSignatureType(type)
    setPreviewLoadFailed(false)
  }

  const handleUpload = async () => {
    if (!user) return
    const result = await launchImageLibrary({ mediaType: 'photo', quality: 0.8, selectionLimit: 1 })
    if (result.didCancel) return
    if (result.errorCode) { showAlert('Error', result.errorMessage ?? 'Could not open photo library'); return }
    const asset = result.assets?.[0]
    if (!asset?.uri) return

    setUploading(true)
    try {
      const response = await fetch(asset.uri)
      const data = await response.arrayBuffer()
      await saveSignature(data, asset.type ?? 'image/jpeg', 'uploaded')
    } catch (e: any) {
      showAlert('Error', e?.message ?? 'Failed to upload signature')
    } finally {
      setUploading(false)
    }
  }

  const handleConfirmDrawing = () => {
    setSavingDrawing(true)
    canvasRef.current?.readSignature()
  }

  const handleDraw = async (dataUrl: string) => {
    try {
      const data = dataUrlToArrayBuffer(dataUrl)
      await saveSignature(data, 'image/png', 'drawn')
      setDrawerOpen(false)
    } catch (e: any) {
      showAlert('Error', e?.message ?? 'Failed to save signature')
    } finally {
      setSavingDrawing(false)
    }
  }

  const handleEmptyDrawing = () => {
    setSavingDrawing(false)
    showAlert('Nothing to save', 'Draw your signature in the box first')
  }

  const handleClear = async () => {
    if (!user) return
    showAlert('Remove signature', 'Remove your signature from documents?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await updateProfile(user.id, { signature_type: null, signature_url: null } as any)
          await deleteFile('signatures', user.id, 'signature.png')
          setSignatureUrl(null)
          setSignatureType(null)
        },
      },
    ])
  }

  if (loading) {
    return (
      <SafeAreaView style={s.safe}>
        <NavBar title="Signature" onBack={() => navigation.goBack()} />
        <Loader style={{ flex: 1 }} />
      </SafeAreaView>
    )
  }

  const hasSignature = !!signatureUrl

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <NavBar title="Signature" onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

        {/* Current status */}
        <View style={s.statusRow}>
          <View style={[s.statusDot, { backgroundColor: hasSignature ? '#10B981' : '#CBD5E1' }]} />
          <Text style={s.statusText}>
            {hasSignature
              ? `${signatureType === 'drawn' ? 'Drawn' : 'Uploaded'} signature active`
              : 'No signature set'}
          </Text>
        </View>

        {/* Preview — matches how the signature is placed on estimates/invoices/receipts */}
        <Text style={s.sectionTitle}>PREVIEW</Text>
        <View style={s.previewCard}>
          <View style={s.previewImageBox}>
            {hasSignature && !previewLoadFailed ? (
              <Image
                source={{ uri: signatureUrl! }}
                style={s.previewImage}
                resizeMode="contain"
                onError={() => setPreviewLoadFailed(true)}
              />
            ) : (
              <Text style={s.previewEmpty}>Your signature will appear here</Text>
            )}
          </View>
          <View style={s.previewLine} />
          <Text style={s.previewCaption}>Authorised signature</Text>
        </View>

        {/* Upload */}
        <Text style={s.sectionTitle}>UPLOAD</Text>
        <TouchableOpacity style={s.optionCard} onPress={handleUpload} disabled={uploading} activeOpacity={0.7}>
          <View style={s.optionIcon}>
            {uploading ? <ActivityIndicator color="#4F46E5" /> : <ImageUp size={20} color="#4F46E5" />}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.optionTitle}>Upload from photo library</Text>
            <Text style={s.optionSub}>Choose an image of your signature</Text>
          </View>
        </TouchableOpacity>

        {/* Draw */}
        <Text style={s.sectionTitle}>DRAW</Text>
        <TouchableOpacity style={s.optionCard} onPress={() => setDrawerOpen(true)} activeOpacity={0.7}>
          <View style={s.optionIcon}>
            <PenLine size={20} color="#4F46E5" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.optionTitle}>Draw with your finger</Text>
            <Text style={s.optionSub}>Sign directly on the screen</Text>
          </View>
        </TouchableOpacity>

        {/* Clear */}
        {hasSignature && (
          <>
            <Text style={[s.sectionTitle, { color: '#EF4444' }]}>REMOVE</Text>
            <TouchableOpacity style={s.dangerBtn} onPress={handleClear}>
              <Text style={s.dangerBtnText}>Remove signature</Text>
            </TouchableOpacity>
          </>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      <Modal visible={drawerOpen} animationType="slide" onRequestClose={() => setDrawerOpen(false)}>
        {/* RN's Modal mounts in its own native view hierarchy on iOS, so it doesn't
            inherit the app-level SafeAreaProvider — insets come back as 0 without
            this nested provider. */}
        <SafeAreaProvider>
          <SafeAreaView style={s.drawSafe}>
            <View style={s.navBar}>
              <TouchableOpacity onPress={() => setDrawerOpen(false)} style={{ padding: 4 }}>
                <X size={22} color="#64748B" />
              </TouchableOpacity>
              <Text style={s.navTitle}>Draw signature</Text>
              <View style={{ width: 28 }} />
            </View>

            <View style={s.drawContent}>
              <Text style={s.drawHint}>Sign in the box below, the way it'll appear on your documents</Text>

              {/* Fixed-size box matching the signature's actual footprint on a
                  document, rather than a full-screen canvas — the WebView's own
                  Clear/Save footer is hidden (see CANVAS_WEB_STYLE); we drive it
                  with our own buttons below instead so nothing can get clipped. */}
              <View style={s.canvasBox}>
                <SignatureCanvas
                  ref={canvasRef}
                  onOK={handleDraw}
                  onEmpty={handleEmptyDrawing}
                  penColor="#0F172A"
                  backgroundColor="#FFFFFF"
                  webStyle={CANVAS_WEB_STYLE}
                  style={{ flex: 1 }}
                />
              </View>

              <View style={s.drawActions}>
                <TouchableOpacity
                  style={s.undoBtn}
                  onPress={() => canvasRef.current?.undo()}
                  disabled={savingDrawing}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Undo2 size={20} color="#64748B" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={s.clearBtn}
                  onPress={() => canvasRef.current?.clearSignature()}
                  disabled={savingDrawing}
                >
                  <Text style={s.clearBtnText}>Clear</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[s.confirmBtn, savingDrawing && { opacity: 0.6 }]}
                  onPress={handleConfirmDrawing}
                  disabled={savingDrawing}
                >
                  {savingDrawing
                    ? <ActivityIndicator color="#fff" size="small" />
                    : <Text style={s.confirmBtnText}>Save signature</Text>}
                </TouchableOpacity>
              </View>
            </View>
          </SafeAreaView>
        </SafeAreaProvider>
      </Modal>
    </SafeAreaView>
  )
}

const CANVAS_WEB_STYLE = `
  .m-signature-pad { box-shadow: none; border: none; margin: 0; height: 100%; }
  .m-signature-pad--body { border: none; height: 100%; }
  .m-signature-pad--footer { display: none; }
  body,html { background-color: #FFFFFF; height: 100%; }
`

function NavBar({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <View style={s.navBar}>
      <TouchableOpacity onPress={onBack} style={{ padding: 4 }}>
        <ChevronLeft size={22} color="#64748B" />
      </TouchableOpacity>
      <Text style={s.navTitle}>{title}</Text>
      <View style={{ width: 28 }} />
    </View>
  )
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F8FAFC' },
  drawSafe: { flex: 1, backgroundColor: '#FFFFFF' },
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
  drawContent: { flex: 1, padding: 20, alignItems: 'center' },
  drawHint: { fontSize: 13, color: '#64748B', textAlign: 'center', marginBottom: 20 },
  canvasBox: {
    width: '100%',
    height: 180,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  drawActions: { flexDirection: 'row', gap: 10, width: '100%', marginTop: 24 },
  undoBtn: {
    width: 50,
    height: 50,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  clearBtn: {
    flex: 1,
    height: 50,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  clearBtnText: { fontSize: 15, fontWeight: '600', color: '#64748B' },
  confirmBtn: {
    flex: 2,
    height: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4F46E5',
  },
  confirmBtnText: { fontSize: 15, fontWeight: '600', color: '#FFFFFF' },
  scroll: { padding: 20 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 13, fontWeight: '500', color: '#64748B' },
  previewCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 20,
  },
  previewImageBox: {
    height: 60,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  previewImage: { width: '100%', height: '100%' },
  previewEmpty: { fontSize: 13, color: '#CBD5E1', fontStyle: 'italic', marginBottom: 8 },
  previewLine: { height: 1, backgroundColor: '#1E293B', marginTop: 8 },
  previewCaption: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: '#64748B',
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.8,
    marginTop: 20,
    marginBottom: 10,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
  },
  optionIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTitle: { fontSize: 14, fontWeight: '600', color: '#0F172A', marginBottom: 2 },
  optionSub: { fontSize: 12, color: '#94A3B8' },
  dangerBtn: {
    borderWidth: 1.5,
    borderColor: '#FCA5A5',
    borderRadius: 12,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF1F1',
  },
  dangerBtnText: { fontSize: 14, fontWeight: '600', color: '#DC2626' },
})
