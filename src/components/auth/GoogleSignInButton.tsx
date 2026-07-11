import React from 'react'
import { Image, StyleSheet, Text, TouchableOpacity, ActivityIndicator } from 'react-native'

type Props = {
  onPress: () => void
  loading?: boolean
  disabled?: boolean
}

export default function GoogleSignInButton({ onPress, loading, disabled }: Props) {
  const isDisabled = disabled || loading

  return (
    <TouchableOpacity
      style={[styles.outline, isDisabled && styles.disabled]}
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator color="#64748B" />
      ) : (
        <>
          <Image
            source={require('../../assets/Google.png')}
            style={styles.icon}
            resizeMode="contain"
          />
          <Text style={styles.text}>Continue with Google</Text>
        </>
      )}
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  outline: {
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  disabled: { opacity: 0.6 },
  icon: { width: 18, height: 18, marginRight: 8 },
  text: { fontSize: 15, fontWeight: '500', color: '#0F172A' },
})
