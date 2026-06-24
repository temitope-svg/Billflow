import React, { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, StyleSheet, TextInputProps } from 'react-native'
import { Eye, EyeOff } from 'lucide-react-native'

interface Props extends TextInputProps {
  label: string
  isPassword?: boolean
  error?: string
}

export default function AuthInput({ label, isPassword, error, ...rest }: Props) {
  const [visible, setVisible] = useState(false)

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputRow, error ? styles.inputError : styles.inputNormal]}>
        <TextInput
          style={styles.input}
          placeholderTextColor="#94A3B8"
          secureTextEntry={isPassword && !visible}
          autoCapitalize="none"
          autoCorrect={false}
          {...rest}
        />
        {isPassword && (
          <TouchableOpacity onPress={() => setVisible(!visible)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            {visible ? <EyeOff size={18} color="#94A3B8" /> : <Eye size={18} color="#94A3B8" />}
          </TouchableOpacity>
        )}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: 14 },
  label: { fontSize: 13, fontWeight: '500', color: '#374151', marginBottom: 6 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    height: 46,
    backgroundColor: '#F8FAFC',
  },
  inputNormal: { borderColor: '#E2E8F0' },
  inputError: { borderColor: '#EF4444' },
  input: { flex: 1, fontSize: 15, color: '#0F172A' },
error: { fontSize: 12, color: '#EF4444', marginTop: 4 },
})
