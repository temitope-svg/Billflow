import React from 'react'
import { View, StyleSheet } from 'react-native'

interface Props {
  size?: number
}

export default function InvoicioLogo({ size = 52 }: Props) {
  const scale = size / 28
  const s = (v: number) => Math.round(v * scale)

  return (
    <View style={[styles.container, { width: size, height: size, borderRadius: s(7) }]}>
      {/* top-left tall rect */}
      <View style={[styles.rect, { left: s(3), top: s(3), width: s(9), height: s(12), opacity: 0.95, borderRadius: s(2) }]} />
      {/* top-right wide rect */}
      <View style={[styles.rect, { left: s(15), top: s(3), width: s(9), height: s(7), opacity: 0.65, borderRadius: s(2) }]} />
      {/* bottom-right wide rect */}
      <View style={[styles.rect, { left: s(15), top: s(13), width: s(9), height: s(10), opacity: 0.85, borderRadius: s(2) }]} />
      {/* bottom-left short rect */}
      <View style={[styles.rect, { left: s(3), top: s(18), width: s(9), height: s(6), opacity: 0.5, borderRadius: s(2) }]} />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#4F46E5',
    position: 'relative',
    overflow: 'hidden',
  },
  rect: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
  },
})
