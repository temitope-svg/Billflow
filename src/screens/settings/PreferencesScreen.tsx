import React, { useEffect, useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { ChevronLeft } from 'lucide-react-native'
import { SettingsStackParams } from '../../navigation/types'
import { useAuth } from '../../hooks/useAuth'
import { getProfile, updateProfile } from '../../services/profile'
import { showAlert } from '../../components/AppAlert'
import { CURRENCIES, CURRENCY_SYMBOLS } from '../../constants/currencies'
import { UserProfile } from '../../types/database'
import Loader from '../../components/Loader'

type Props = {
  navigation: NativeStackNavigationProp<SettingsStackParams, 'Preferences'>
}

const DATE_FORMATS = ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD', 'DD MMM YYYY']

export default function PreferencesScreen({ navigation }: Props) {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [currency, setCurrency] = useState('NGN')
  const [dateFormat, setDateFormat] = useState('DD/MM/YYYY')
  const [defaultVat, setDefaultVat] = useState('')

  useEffect(() => {
    if (!user) return
    getProfile(user.id).then(({ data }) => {
      if (data) {
        const p = data as unknown as UserProfile
        setCurrency(p.currency ?? 'NGN')
        setDateFormat(p.date_format ?? 'DD/MM/YYYY')
        setDefaultVat(p.default_vat_rate != null ? String(p.default_vat_rate) : '')
      }
      setLoading(false)
    })
  }, [user])

  const handleSave = async () => {
    if (!user) return
    const vat = defaultVat ? parseFloat(defaultVat) : null
    if (defaultVat && isNaN(vat!)) { showAlert('Invalid', 'VAT rate must be a number'); return }
    setSaving(true)
    const { error } = await updateProfile(user.id, {
      currency,
      date_format: dateFormat,
      default_vat_rate: vat,
    } as any)
    setSaving(false)
    if (error) { showAlert('Error', error.message); return }
    showAlert('Saved', 'Preferences updated', [
      { text: 'OK', onPress: () => navigation.goBack() },
    ])
  }

  if (loading) {
    return (
      <SafeAreaView style={s.safe}>
        <NavBar title="Preferences" onBack={() => navigation.goBack()} />
        <Loader style={{ flex: 1 }} />
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <NavBar title="Preferences" onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

        <SectionTitle title="CURRENCY" />
        <View style={s.chipRow}>
          {CURRENCIES.map(c => (
            <TouchableOpacity
              key={c}
              style={[s.chip, currency === c && s.chipActive]}
              onPress={() => setCurrency(c)}
            >
              <Text style={[s.chipText, currency === c && s.chipTextActive]}>{c}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={s.note}>Amounts will display as {CURRENCY_SYMBOLS[currency]}</Text>

        <SectionTitle title="DATE FORMAT" />
        <View style={s.optionList}>
          {DATE_FORMATS.map((f, idx) => (
            <View key={f}>
              {idx > 0 && <View style={s.divider} />}
              <TouchableOpacity style={s.optionRow} onPress={() => setDateFormat(f)}>
                <View style={[s.radio, dateFormat === f && s.radioActive]}>
                  {dateFormat === f && <View style={s.radioDot} />}
                </View>
                <Text style={s.optionText}>{f}</Text>
                <Text style={s.optionExample}>
                  {f === 'DD/MM/YYYY' ? '31/12/2025'
                    : f === 'MM/DD/YYYY' ? '12/31/2025'
                    : f === 'YYYY-MM-DD' ? '2025-12-31'
                    : '31 Dec 2025'}
                </Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>

        <SectionTitle title="TAX" />
        <View style={s.card}>
          <Text style={s.label}>Default VAT rate (%)</Text>
          <TextInput
            style={s.input}
            value={defaultVat}
            onChangeText={setDefaultVat}
            keyboardType="decimal-pad"
            placeholder="e.g. 7.5"
            placeholderTextColor="#94A3B8"
          />
          <Text style={s.note}>Applied automatically on new invoices. Leave blank to disable.</Text>
        </View>

        <TouchableOpacity
          style={[s.saveBtn, saving && { opacity: 0.6 }]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving
            ? <ActivityIndicator color="#fff" />
            : <Text style={s.saveBtnText}>Save preferences</Text>}
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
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
  scroll: { padding: 20 },
  sectionTitle: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.8,
    marginTop: 20,
    marginBottom: 10,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  chipActive: { backgroundColor: '#EEF2FF', borderColor: '#4F46E5', borderWidth: 1.5 },
  chipText: { fontSize: 13, fontWeight: '500', color: '#64748B' },
  chipTextActive: { color: '#4F46E5', fontWeight: '600' },
  note: { fontSize: 11, color: '#94A3B8', marginTop: 8 },
  optionList: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  divider: { height: 1, backgroundColor: '#F1F5F9', marginHorizontal: 14 },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: { borderColor: '#4F46E5' },
  radioDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#4F46E5' },
  optionText: { flex: 1, fontSize: 14, color: '#0F172A' },
  optionExample: { fontSize: 11, color: '#94A3B8' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    gap: 8,
  },
  label: { fontSize: 13, fontWeight: '500', color: '#374151' },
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
