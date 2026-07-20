import React from 'react'
import { View, Text, TouchableOpacity, StyleSheet, Modal, Pressable } from 'react-native'
import { Building2 } from 'lucide-react-native'

interface BusinessProfileSetupModalProps {
  open: boolean
  onSkip: () => void
  onClose: () => void
  onSetup: () => void
  title?: string
  description?: string
  skipLabel?: string
  hideSkip?: boolean
}

export function BusinessProfileSetupModal({
  open,
  onSkip,
  onClose,
  onSetup,
  title = 'Finish setting up your business profile',
  description = "Add your business name and logo in your profile settings and we'll auto-fill them on every estimate, invoice and receipt — so you never have to enter them manually again.",
  skipLabel = 'Skip for now',
  hideSkip = false,
}: BusinessProfileSetupModalProps) {
  const handleSetup = () => {
    onClose()
    onSetup()
  }

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={hideSkip ? onClose : onSkip}>
      <Pressable style={s.backdrop} onPress={hideSkip ? undefined : onSkip}>
        <Pressable style={s.card} onPress={() => {}}>
          <View style={s.header}>
            <View style={s.iconBox}>
              <Building2 size={20} color="#4F46E5" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.title}>{title}</Text>
              <Text style={s.desc}>{description}</Text>
            </View>
          </View>

          <View style={s.actions}>
            {!hideSkip && (
              <TouchableOpacity style={[s.btn, s.btnGhost]} onPress={onSkip} activeOpacity={0.8}>
                <Text style={s.btnGhostText}>{skipLabel}</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={[s.btn, s.btnPrimary]} onPress={handleSetup} activeOpacity={0.8}>
              <Text style={s.btnPrimaryText}>Set up profile</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  )
}

const s = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
  },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 20 },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 15, fontWeight: '700', color: '#0F172A', marginBottom: 4 },
  desc: { fontSize: 12, lineHeight: 18, color: '#64748B' },
  actions: { flexDirection: 'row', gap: 8 },
  btn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnGhost: { backgroundColor: '#F1F5F9' },
  btnGhostText: { fontSize: 14, fontWeight: '600', color: '#475569' },
  btnPrimary: { backgroundColor: '#4F46E5' },
  btnPrimaryText: { fontSize: 14, fontWeight: '600', color: '#FFFFFF' },
})
