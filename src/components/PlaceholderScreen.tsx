import React from 'react'
import { View, Text } from 'react-native'

interface Props {
  name: string
  accent?: string
  subtitle?: string
}

export default function PlaceholderScreen({ name, accent = '#4F46E5', subtitle = 'Coming soon' }: Props) {
  return (
    <View style={{ flex: 1, backgroundColor: '#F8FAFC', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
      <View style={{ width: 52, height: 52, borderRadius: 15, backgroundColor: accent, opacity: 0.12 }} />
      <Text style={{ fontSize: 17, fontWeight: '600', color: '#0F172A', marginTop: 4 }}>{name}</Text>
      <Text style={{ fontSize: 12, color: '#94A3B8' }}>{subtitle}</Text>
    </View>
  )
}
