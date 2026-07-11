import React, { useEffect, useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { launchImageLibrary } from 'react-native-image-picker'
import { ChevronLeft, Building2 } from 'lucide-react-native'
import { SettingsStackParams } from '../../navigation/types'
import { useAuth } from '../../hooks/useAuth'
import { getProfile, updateProfile } from '../../services/profile'
import { uploadLogo } from '../../services/storage'
import { UserProfile } from '../../types/database'
import PhoneField from '../../components/PhoneField'
import { showAlert } from '../../components/AppAlert'
import { Country, DEFAULT_COUNTRY, findCountryByDial } from '../../constants/countries'
import Loader from '../../components/Loader'

const splitPhone = (phone: string | null): { country: Country; number: string } => {
  if (!phone) return { country: DEFAULT_COUNTRY, number: '' }
  const match = phone.match(/^(\+\d{1,4})\s*(.*)$/)
  if (!match) return { country: DEFAULT_COUNTRY, number: phone }
  const country = findCountryByDial(match[1]) ?? DEFAULT_COUNTRY
  return { country, number: match[2] }
}

type Props = {
  navigation: NativeStackNavigationProp<SettingsStackParams, 'BusinessProfile'>
}

export default function BusinessProfileScreen({ navigation }: Props) {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [businessName, setBusinessName] = useState('')
  const [email, setEmail] = useState('')
  const [phoneCountry, setPhoneCountry] = useState<Country>(DEFAULT_COUNTRY)
  const [phoneNumber, setPhoneNumber] = useState('')
  const [address, setAddress] = useState('')
  const [website, setWebsite] = useState('')
  const [taxId, setTaxId] = useState('')
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [logoLoadFailed, setLogoLoadFailed] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(false)

  useEffect(() => {
    if (!user) return
    getProfile(user.id).then(({ data }) => {
      if (data) {
        const p = data as unknown as UserProfile
        const { country, number } = splitPhone(p.phone)
        setBusinessName(p.business_name ?? '')
        setEmail(p.email ?? '')
        setPhoneCountry(country)
        setPhoneNumber(number)
        setAddress(p.address ?? '')
        setWebsite(p.website ?? '')
        setTaxId(p.tax_id ?? '')
        setLogoUrl(p.logo_url ?? null)
        setLogoLoadFailed(false)
      }
      setLoading(false)
    })
  }, [user])

  const handleUploadLogo = async () => {
    if (!user) return
    const result = await launchImageLibrary({ mediaType: 'photo', quality: 0.8, selectionLimit: 1 })
    if (result.didCancel) return
    if (result.errorCode) { showAlert('Error', result.errorMessage ?? 'Could not open photo library'); return }
    const asset = result.assets?.[0]
    if (!asset?.uri) return

    setUploadingLogo(true)
    try {
      const response = await fetch(asset.uri)
      const data = await response.arrayBuffer()
      const { url, error } = await uploadLogo(user.id, data, asset.type ?? 'image/jpeg')
      if (error) throw error
      const { error: updateError } = await updateProfile(user.id, { logo_url: url })
      if (updateError) throw updateError
      setLogoUrl(url)
      setLogoLoadFailed(false)
    } catch (e: any) {
      showAlert('Error', e?.message ?? 'Failed to upload logo')
    } finally {
      setUploadingLogo(false)
    }
  }

  const handleSave = async () => {
    if (!user) return
    if (!businessName.trim()) { showAlert('Required', 'Business name is required'); return }
    setSaving(true)
    const phone = phoneNumber.trim() ? `${phoneCountry.dial} ${phoneNumber.trim()}` : null
    const { error } = await updateProfile(user.id, {
      business_name: businessName.trim() || null,
      phone,
      address: address.trim() || null,
      website: website.trim() || null,
      tax_id: taxId.trim() || null,
    } as any)
    setSaving(false)
    if (error) { showAlert('Error', error.message); return }
    showAlert('Saved', 'Business profile updated', [
      { text: 'OK', onPress: () => navigation.goBack() },
    ])
  }

  if (loading) {
    return (
      <SafeAreaView style={s.safe}>
        <NavBar title="Business profile" onBack={() => navigation.goBack()} />
        <Loader style={{ flex: 1 }} />
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <NavBar title="Business profile" onBack={() => navigation.goBack()} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

          {/* Logo */}
          <View style={s.logoSection}>
            <TouchableOpacity style={s.logoBox} onPress={handleUploadLogo} disabled={uploadingLogo} activeOpacity={0.7}>
              {uploadingLogo ? (
                <ActivityIndicator color="#4F46E5" />
              ) : logoUrl && !logoLoadFailed ? (
                <Image
                  source={{ uri: logoUrl }}
                  style={s.logoImage}
                  resizeMode="cover"
                  onError={(e) => {
                    console.warn('Logo failed to load — is the "logos" bucket set to public in Supabase?', e.nativeEvent.error)
                    setLogoLoadFailed(true)
                  }}
                />
              ) : (
                <Building2 size={28} color="#818CF8" />
              )}
            </TouchableOpacity>
            <TouchableOpacity onPress={handleUploadLogo} disabled={uploadingLogo}>
              <Text style={s.logoBtn}>{logoUrl ? 'Change logo' : 'Upload logo'}</Text>
            </TouchableOpacity>
            <Text style={s.logoDim}>PNG or JPG, max 2 MB</Text>
          </View>

          <SectionTitle title="BUSINESS INFO" />
          <Field label="Business name" value={businessName} onChange={setBusinessName} placeholder="e.g. Acme Design Studio" />
          <Field label="Email" value={email} onChange={setEmail} placeholder="business@example.com" keyboard="email-address" editable={false} />
          <PhoneField
            label="Phone"
            country={phoneCountry}
            number={phoneNumber}
            onChangeCountry={setPhoneCountry}
            onChangeNumber={setPhoneNumber}
            placeholder="800 000 0000"
          />
          <Field label="Address" value={address} onChange={setAddress} placeholder="Street, City, State" multiline />
          <Field label="Website" value={website} onChange={setWebsite} placeholder="https://yoursite.com" keyboard="url" />

          <SectionTitle title="TAX" />
          <Field label="Tax ID / RC number" value={taxId} onChange={setTaxId} placeholder="e.g. RC-1234567" />

          <TouchableOpacity
            style={[s.saveBtn, saving && { opacity: 0.6 }]}
            onPress={handleSave}
            disabled={saving}
          >
            {saving
              ? <ActivityIndicator color="#fff" />
              : <Text style={s.saveBtnText}>Save changes</Text>}
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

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

function SectionTitle({ title }: { title: string }) {
  return <Text style={s.sectionTitle}>{title}</Text>
}

function Field({
  label, value, onChange, placeholder, keyboard, multiline, editable = true,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  keyboard?: any
  multiline?: boolean
  editable?: boolean
}) {
  return (
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        style={[s.input, multiline && s.inputMulti, !editable && { color: '#94A3B8', backgroundColor: '#F8FAFC' }]}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor="#94A3B8"
        keyboardType={keyboard ?? 'default'}
        multiline={multiline}
        numberOfLines={multiline ? 3 : 1}
        editable={editable}
        autoCapitalize={keyboard === 'email-address' || keyboard === 'url' ? 'none' : 'words'}
      />
      {!editable && <Text style={s.fieldNote}>Change email in Account Settings</Text>}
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
  navTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  scroll: { padding: 20, gap: 0 },
  logoSection: { alignItems: 'center', paddingVertical: 20, gap: 8 },
  logoBox: {
    width: 80,
    height: 80,
    borderRadius: 20,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#C7D2FE',
    borderStyle: 'dashed',
    overflow: 'hidden',
  },
  logoImage: { width: '100%', height: '100%' },
  logoBtn: { fontSize: 13, fontWeight: '600', color: '#4F46E5' },
  logoDim: { fontSize: 11, color: '#94A3B8' },
  sectionTitle: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.8,
    marginTop: 20,
    marginBottom: 10,
  },
  field: { marginBottom: 14 },
  label: { fontSize: 13, fontWeight: '500', color: '#374151', marginBottom: 6 },
  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    height: 46,
    fontSize: 14,
    color: '#0F172A',
  },
  inputMulti: {
    height: 80,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  fieldNote: { fontSize: 10, color: '#94A3B8', marginTop: 4 },
  saveBtn: {
    marginTop: 24,
    backgroundColor: '#4F46E5',
    borderRadius: 12,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: { fontSize: 15, fontWeight: '600', color: '#FFFFFF' },
})
