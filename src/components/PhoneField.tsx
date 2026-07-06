import React, { useMemo, useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Modal,
  FlatList,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ChevronDown, Search, X } from 'lucide-react-native'
import { Country, COUNTRIES, flagFor } from '../constants/countries'

interface Props {
  label: string
  country: Country
  number: string
  onChangeCountry: (country: Country) => void
  onChangeNumber: (number: string) => void
  placeholder?: string
}

export default function PhoneField({
  label, country, number, onChangeCountry, onChangeNumber, placeholder,
}: Props) {
  const [pickerOpen, setPickerOpen] = useState(false)
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return COUNTRIES
    return COUNTRIES.filter(
      (c) => c.name.toLowerCase().includes(q) || c.dial.includes(q),
    )
  }, [query])

  return (
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      <View style={s.row}>
        <TouchableOpacity style={s.codeBtn} onPress={() => setPickerOpen(true)} activeOpacity={0.7}>
          <Text style={s.flag}>{flagFor(country.iso2)}</Text>
          <Text style={s.codeText}>{country.dial}</Text>
          <ChevronDown size={14} color="#64748B" />
        </TouchableOpacity>
        <TextInput
          style={s.input}
          value={number}
          onChangeText={onChangeNumber}
          placeholder={placeholder}
          placeholderTextColor="#94A3B8"
          keyboardType="phone-pad"
        />
      </View>

      <Modal visible={pickerOpen} animationType="slide" onRequestClose={() => setPickerOpen(false)}>
        <SafeAreaView style={s.modalSafe}>
          <View style={s.modalHeader}>
            <Text style={s.modalTitle}>Select country</Text>
            <TouchableOpacity onPress={() => setPickerOpen(false)} style={s.closeBtn}>
              <X size={20} color="#64748B" />
            </TouchableOpacity>
          </View>
          <View style={s.searchRow}>
            <Search size={16} color="#94A3B8" />
            <TextInput
              style={s.searchInput}
              value={query}
              onChangeText={setQuery}
              placeholder="Search country or code"
              placeholderTextColor="#94A3B8"
              autoCapitalize="none"
            />
          </View>
          <FlatList
            data={filtered}
            keyExtractor={(item) => item.iso2}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <TouchableOpacity
                style={s.countryRow}
                onPress={() => {
                  onChangeCountry(item)
                  setPickerOpen(false)
                  setQuery('')
                }}
              >
                <Text style={s.flag}>{flagFor(item.iso2)}</Text>
                <Text style={s.countryName}>{item.name}</Text>
                <Text style={s.countryDial}>{item.dial}</Text>
              </TouchableOpacity>
            )}
          />
        </SafeAreaView>
      </Modal>
    </View>
  )
}

const s = StyleSheet.create({
  field: { marginBottom: 14 },
  label: { fontSize: 13, fontWeight: '500', color: '#374151', marginBottom: 6 },
  row: { flexDirection: 'row', gap: 8 },
  codeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 10,
    height: 46,
  },
  flag: { fontSize: 18 },
  codeText: { fontSize: 14, color: '#0F172A', fontWeight: '500' },
  input: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    height: 46,
    fontSize: 14,
    color: '#0F172A',
  },
  modalSafe: { flex: 1, backgroundColor: '#FFFFFF' },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  modalTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  closeBtn: { padding: 4 },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    margin: 16,
    marginBottom: 8,
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    height: 42,
  },
  searchInput: { flex: 1, fontSize: 14, color: '#0F172A' },
  countryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  countryName: { flex: 1, fontSize: 14, color: '#0F172A' },
  countryDial: { fontSize: 13, color: '#64748B', fontWeight: '500' },
})
