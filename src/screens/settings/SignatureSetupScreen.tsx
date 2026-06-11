import React, { useEffect, useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { SettingsStackParams } from '../../navigation/types'
import { useAuth } from '../../hooks/useAuth'
import { getProfile, updateProfile } from '../../services/profile'
import { UserProfile } from '../../types/database'

type Props = {
  navigation: NativeStackNavigationProp<SettingsStackParams, 'SignatureSetup'>
}

export default function SignatureSetupScreen({ navigation }: Props) {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [sigText, setSigText] = useState('')
  const [sigType, setSigType] = useState<'text' | 'none'>('none')

  useEffect(() => {
    if (!user) return
    getProfile(user.id).then(({ data }) => {
      if (data) {
        const p = data as any
        if (p.signature_type && p.business_name) {
          setSigText(p.business_name)
          setSigType('text')
        }
      }
      setLoading(false)
    })
  }, [user])

  const handleSave = async () => {
    if (!user) return
    if (!sigText.trim()) { Alert.alert('Required', 'Enter a name for your signature'); return }
    setSaving(true)
    const { error } = await updateProfile(user.id, {
      signature_type: 'text',
    } as any)
    setSaving(false)
    if (error) { Alert.alert('Error', error.message); return }
    setSigType('text')
    Alert.alert('Saved', 'Signature updated successfully')
  }

  const handleClear = async () => {
    if (!user) return
    Alert.alert('Remove signature', 'Remove your signature from documents?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await updateProfile(user.id, { signature_type: null, signature_url: null } as any)
          setSigText('')
          setSigType('none')
        },
      },
    ])
  }

  if (loading) {
    return (
      <SafeAreaView style={s.safe}>
        <NavBar title="Signature" onBack={() => navigation.goBack()} />
        <ActivityIndicator color="#4F46E5" style={{ flex: 1 }} />
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <NavBar title="Signature" onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

        {/* Current status */}
        <View style={[s.statusBox, { backgroundColor: sigType === 'text' ? '#ECFDF5' : '#F8FAFC' }]}>
          <Text style={{ fontSize: 24 }}>{sigType === 'text' ? '✅' : '📝'}</Text>
          <View style={{ flex: 1 }}>
            <Text style={s.statusTitle}>
              {sigType === 'text' ? 'Signature active' : 'No signature set'}
            </Text>
            <Text style={s.statusSub}>
              {sigType === 'text'
                ? 'Your signature appears on documents when enabled'
                : 'Add a signature to give your documents a professional touch'}
            </Text>
          </View>
        </View>

        {/* Text signature */}
        <Text style={s.sectionTitle}>TEXT SIGNATURE</Text>
        <View style={s.card}>
          <Text style={s.label}>Your name or business name</Text>
          <TextInput
            style={s.input}
            value={sigText}
            onChangeText={setSigText}
            placeholder="e.g. Adebayo Okafor"
            placeholderTextColor="#94A3B8"
            autoCapitalize="words"
          />
          <Text style={s.label}>Preview</Text>
          <View style={s.previewBox}>
            {sigText ? (
              <Text style={[s.previewSig, { fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif' }]}>
                {sigText}
              </Text>
            ) : (
              <Text style={s.previewEmpty}>Your signature will appear here</Text>
            )}
            <View style={s.sigLine} />
          </View>

          <TouchableOpacity
            style={[s.saveBtn, (saving || !sigText.trim()) && { opacity: 0.5 }]}
            onPress={handleSave}
            disabled={saving || !sigText.trim()}
          >
            {saving
              ? <ActivityIndicator color="#fff" size="small" />
              : <Text style={s.saveBtnText}>Save signature</Text>}
          </TouchableOpacity>
        </View>

        {/* Upload option — coming soon */}
        <Text style={s.sectionTitle}>DRAW OR UPLOAD</Text>
        <View style={s.comingSoonCard}>
          <Text style={{ fontSize: 28, marginBottom: 8 }}>✍</Text>
          <Text style={s.comingSoonTitle}>Coming soon</Text>
          <Text style={s.comingSoonSub}>Draw your signature or upload an image in a future update</Text>
        </View>

        {/* Clear */}
        {sigType !== 'none' && (
          <>
            <Text style={[s.sectionTitle, { color: '#EF4444' }]}>REMOVE</Text>
            <TouchableOpacity style={s.dangerBtn} onPress={handleClear}>
              <Text style={s.dangerBtnText}>Remove signature</Text>
            </TouchableOpacity>
          </>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  )
}

function NavBar({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <View style={s.navBar}>
      <TouchableOpacity onPress={onBack} style={{ padding: 4 }}>
        <Text style={s.backArrow}>←</Text>
      </TouchableOpacity>
      <Text style={s.navTitle}>{title}</Text>
      <View style={{ width: 28 }} />
    </View>
  )
}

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
  scroll: { padding: 20 },
  statusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
  },
  statusTitle: { fontSize: 14, fontWeight: '600', color: '#0F172A', marginBottom: 2 },
  statusSub: { fontSize: 12, color: '#64748B', lineHeight: 18 },
  sectionTitle: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.8,
    marginTop: 20,
    marginBottom: 10,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    gap: 10,
  },
  label: { fontSize: 12, fontWeight: '500', color: '#374151' },
  input: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    height: 46,
    fontSize: 14,
    color: '#0F172A',
  },
  previewBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    minHeight: 60,
    justifyContent: 'flex-end',
  },
  previewSig: { fontSize: 28, color: '#4F46E5', fontStyle: 'italic', marginBottom: 6 },
  previewEmpty: { fontSize: 13, color: '#CBD5E1', marginBottom: 8, fontStyle: 'italic' },
  sigLine: { height: 1, backgroundColor: '#CBD5E1' },
  saveBtn: {
    backgroundColor: '#4F46E5',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  saveBtnText: { fontSize: 14, fontWeight: '600', color: '#FFFFFF' },
  comingSoonCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderStyle: 'dashed',
    padding: 24,
    alignItems: 'center',
  },
  comingSoonTitle: { fontSize: 14, fontWeight: '600', color: '#94A3B8', marginBottom: 4 },
  comingSoonSub: { fontSize: 12, color: '#CBD5E1', textAlign: 'center' },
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
