import React, { useState } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native'
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker'
import { Calendar } from 'lucide-react-native'
import { formatDate, DateFormatKey } from '../utils/formatDate'
import { useDateFormat } from '../hooks/useDateFormat'

type Props = {
  label?: string
  value: string
  onChange: (isoDate: string) => void
  minimumDate?: Date
}

const toIso = (date: Date) => {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const parseIso = (value: string): Date => {
  if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const parsed = new Date(`${value}T12:00:00`)
    if (!Number.isNaN(parsed.getTime())) return parsed
  }
  return new Date()
}

const formatDisplay = (value: string, dateFormat: DateFormatKey) => {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return 'Select date'
  return formatDate(value, dateFormat)
}

export default function DateField({ label, value, onChange, minimumDate }: Props) {
  const { dateFormat } = useDateFormat()
  const [open, setOpen] = useState(false)

  const onPickerChange = (event: DateTimePickerEvent, date?: Date) => {
    if (Platform.OS === 'android') setOpen(false)
    if (event.type === 'dismissed' || !date) return
    onChange(toIso(date))
  }

  return (
    <View>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <TouchableOpacity style={s.field} onPress={() => setOpen(true)} activeOpacity={0.8}>
        <Text style={[s.value, !value && s.placeholder]}>{formatDisplay(value, dateFormat)}</Text>
        <Calendar size={16} color="#94A3B8" />
      </TouchableOpacity>
      {open && (
        <DateTimePicker
          value={parseIso(value)}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          minimumDate={minimumDate}
          onChange={onPickerChange}
        />
      )}
    </View>
  )
}

const s = StyleSheet.create({
  label: { fontSize: 11, fontWeight: '600', color: '#64748B', marginBottom: 4 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    height: 44,
  },
  value: { fontSize: 14, color: '#0F172A' },
  placeholder: { color: '#94A3B8' },
})
