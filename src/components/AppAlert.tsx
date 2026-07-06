import React, { useState } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, Modal } from 'react-native'

export interface AppAlertButton {
  text: string
  onPress?: () => void
  style?: 'default' | 'cancel' | 'destructive'
}

interface AlertState {
  visible: boolean
  title: string
  message?: string
  buttons: AppAlertButton[]
}

const INITIAL_STATE: AlertState = { visible: false, title: '', buttons: [] }

let dispatch: ((state: AlertState) => void) | null = null

// Drop-in replacement for Alert.alert — same signature, branded UI.
// Works from anywhere as long as <AppAlertProvider /> is mounted once at the app root.
export const showAlert = (title: string, message?: string, buttons?: AppAlertButton[]) => {
  dispatch?.({
    visible: true,
    title,
    message,
    buttons: buttons?.length ? buttons : [{ text: 'OK' }],
  })
}

export default function AppAlertProvider() {
  const [state, setState] = useState<AlertState>(INITIAL_STATE)
  dispatch = setState

  const dismiss = () => setState((s) => ({ ...s, visible: false }))

  const handlePress = (button: AppAlertButton) => {
    dismiss()
    button.onPress?.()
  }

  const stacked = state.buttons.length > 2

  return (
    <Modal visible={state.visible} transparent animationType="fade" onRequestClose={dismiss}>
      <View style={s.backdrop}>
        <View style={s.card}>
          <Text style={s.title}>{state.title}</Text>
          {state.message ? <Text style={s.message}>{state.message}</Text> : null}

          <View style={[s.buttonRow, stacked && s.buttonColumn]}>
            {state.buttons.map((button, index) => (
              <TouchableOpacity
                key={`${button.text}-${index}`}
                style={[
                  s.button,
                  button.style === 'destructive' && s.destructiveButton,
                  button.style === 'cancel' && s.cancelButton,
                  stacked && s.buttonFullWidth,
                ]}
                onPress={() => handlePress(button)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    s.buttonText,
                    button.style === 'cancel' && s.cancelText,
                  ]}
                >
                  {button.text}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  )
}

const s = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 22,
  },
  title: { fontSize: 17, fontWeight: '700', color: '#0F172A', marginBottom: 6, textAlign: 'center' },
  message: { fontSize: 14, color: '#64748B', lineHeight: 20, textAlign: 'center', marginBottom: 8 },
  buttonRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  buttonColumn: { flexDirection: 'column' },
  button: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4F46E5',
  },
  buttonFullWidth: { flex: undefined, width: '100%' },
  destructiveButton: { backgroundColor: '#DC2626' },
  cancelButton: { backgroundColor: '#F1F5F9' },
  buttonText: { fontSize: 15, fontWeight: '600', color: '#FFFFFF' },
  cancelText: { color: '#475569' },
})
