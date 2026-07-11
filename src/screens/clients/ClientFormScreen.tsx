import React, { useEffect, useState } from 'react'
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { RouteProp } from '@react-navigation/native'
import { ChevronLeft } from 'lucide-react-native'
import { ClientsStackParams } from '../../navigation/types'
import { useAuth } from '../../hooks/useAuth'
import { getClient, createClient, updateClient } from '../../services/clients'
import { showAlert } from '../../components/AppAlert'
import Loader from '../../components/Loader'

type Props = {
  navigation: NativeStackNavigationProp<ClientsStackParams, 'ClientForm'>
  route: RouteProp<ClientsStackParams, 'ClientForm'>
}

export default function ClientFormScreen({ navigation, route }: Props) {
  const clientId = route.params?.clientId
  const isEdit = !!clientId
  const { user } = useAuth()

  const [loadingInit, setLoadingInit] = useState(isEdit)
  const [saving, setSaving] = useState(false)

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [taxId, setTaxId] = useState('')
  const [notes, setNotes] = useState('')

  useEffect(() => {
    if (!clientId) return
    getClient(clientId).then(({ data }) => {
      if (data) {
        setName(data.name)
        setEmail(data.email ?? '')
        setPhone(data.phone ?? '')
        setAddress(data.address ?? '')
        setTaxId(data.tax_id ?? '')
        setNotes(data.notes ?? '')
      }
      setLoadingInit(false)
    })
  }, [clientId])

  const handleSave = async () => {
    if (!user) return
    if (!name.trim()) { showAlert('Required', 'Client name is required'); return }

    setSaving(true)

    const payload = {
      name: name.trim(),
      email: email.trim() || null,
      phone: phone.trim() || null,
      address: address.trim() || null,
      tax_id: taxId.trim() || null,
      notes: notes.trim() || null,
    }

    const { error } = isEdit
      ? await updateClient(clientId!, payload)
      : await createClient({ ...payload, user_id: user.id })

    setSaving(false)

    if (error) { showAlert('Error', error.message); return }
    navigation.goBack()
  }

  if (loadingInit) {
    return (
      <SafeAreaView style={s.safe}>
        <Loader style={{ flex: 1 }} />
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.navBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 4 }}>
          <ChevronLeft size={22} color="#64748B" />
        </TouchableOpacity>
        <Text style={s.navTitle}>{isEdit ? 'Edit client' : 'New client'}</Text>
        <View style={{ width: 30 }} />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Field label="Client name">
            <TextInput style={s.inpEdit} placeholder="Client name" value={name} onChangeText={setName} placeholderTextColor="#94A3B8" />
          </Field>
          <View style={s.row2}>
            <View style={{ flex: 1 }}>
              <Text style={s.fieldLabel}>Email</Text>
              <TextInput style={s.inpEdit} placeholder="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholderTextColor="#94A3B8" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.fieldLabel}>Phone</Text>
              <TextInput style={s.inpEdit} placeholder="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholderTextColor="#94A3B8" />
            </View>
          </View>
          <Field label="Address">
            <TextInput style={s.inpEdit} placeholder="Address (optional)" value={address} onChangeText={setAddress} placeholderTextColor="#94A3B8" />
          </Field>
          <Field label="Tax ID">
            <TextInput style={s.inpEdit} placeholder="Tax ID (optional)" value={taxId} onChangeText={setTaxId} placeholderTextColor="#94A3B8" />
          </Field>
          <Field label="Notes">
            <TextInput
              style={[s.inpEdit, { height: 90, textAlignVertical: 'top', paddingTop: 10 }]}
              placeholder="Internal notes about this client..."
              value={notes}
              onChangeText={setNotes}
              multiline
              placeholderTextColor="#94A3B8"
            />
          </Field>

          <View style={{ height: 90 }} />
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={s.cta}>
        <TouchableOpacity style={[s.ctaBtn, saving && { opacity: 0.6 }]} onPress={handleSave} disabled={saving}>
          {saving
            ? <ActivityIndicator color="#fff" />
            : <Text style={s.ctaBtnText}>{isEdit ? 'Save changes' : 'Save client'}</Text>}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={s.field}>
      <Text style={s.fieldLabel}>{label}</Text>
      {children}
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
  navTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  scroll: { padding: 16, paddingTop: 12 },
  field: { marginBottom: 8 },
  fieldLabel: { fontSize: 12, color: '#64748B', fontWeight: '500', marginBottom: 5 },
  row2: { flexDirection: 'row', gap: 10, marginBottom: 8 },
  inpEdit: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: '#0F172A',
  },
  cta: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: '#F8FAFC',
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
