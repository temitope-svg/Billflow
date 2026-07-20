import React, { useState } from 'react'
import { View, TouchableOpacity, StyleSheet, Text, Modal, Pressable, Image } from 'react-native'
import { createBottomTabNavigator, BottomTabBarProps, BottomTabNavigationProp } from '@react-navigation/bottom-tabs'
import { Home, FileText, Users, Settings, ChevronRight, ClipboardList, LucideIcon } from 'lucide-react-native'
import { MainTabParams } from './types'
import { DocumentType } from '../types/database'
import HomeStack from './stacks/HomeStack'
import DocumentsStack from './stacks/DocumentsStack'
import ClientsStack from './stacks/ClientsStack'
import SettingsStack from './stacks/SettingsStack'
import { ProfileSetupPrompt } from '../components/profile/ProfileSetupPrompt'

const Tab = createBottomTabNavigator<MainTabParams>()

type CreateTarget = { screen: string; params: { documentType: DocumentType } }

const receiptIcon = require('../assets/receipt.jpeg')

interface DocTypeOption {
  type: DocumentType
  label: string
  desc: string
  accent: string
  iconBg: string
  icon?: LucideIcon
  image?: any
  // Invoice is the most-used document type, so it stays visually emphasized
  // as the default pick in this sheet — not tied to any actual selection.
  recommended?: boolean
}

const DOC_TYPES: DocTypeOption[] = [
  { type: 'estimate', label: 'Estimate', desc: 'Quote a job before it starts', accent: '#0F172A', iconBg: '#EEF2FF', icon: ClipboardList },
  { type: 'invoice', label: 'Invoice', desc: 'Bill a client for your work', accent: '#3730A3', iconBg: '#C7D2FE', icon: FileText, recommended: true },
  { type: 'receipt', label: 'Receipt', desc: 'Confirm a payment was received', accent: '#0F172A', iconBg: '#FFFBEB', image: receiptIcon },
]

function TabIcon({ name, color }: { name: string; color: string }) {
  const size = 22
  if (name === 'HomeTab') return <Home size={size} color={color} />
  if (name === 'DocumentsTab') return <FileText size={size} color={color} />
  if (name === 'ClientsTab') return <Users size={size} color={color} />
  if (name === 'SettingsTab') return <Settings size={size} color={color} />
  return null
}

function TabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const [showCreate, setShowCreate] = useState(false)

  const handleTypeSelect = (type: DocumentType) => {
    setShowCreate(false)
    // navigation here is the Tab Navigator navigation; getParent() is the Root Stack
    const target: CreateTarget = { screen: 'TemplatePicker', params: { documentType: type } }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    navigation.getParent()?.navigate('CreateFlow' as any, target as any)
  }

  return (
    <>
      <ProfileSetupPrompt navigation={navigation as BottomTabNavigationProp<MainTabParams>} />
      {/* Create type selector bottom sheet */}
      <Modal visible={showCreate} transparent animationType="slide" onRequestClose={() => setShowCreate(false)}>
        <Pressable style={sheet.backdrop} onPress={() => setShowCreate(false)}>
          <Pressable style={sheet.sheet} onPress={() => {}}>
            <View style={sheet.handle} />
            <Text style={sheet.sheetTitle}>Create new document</Text>
            <Text style={sheet.sheetSub}>Choose a document type to get started</Text>
            {DOC_TYPES.map((dt, i) => (
              <TouchableOpacity
                key={dt.type}
                style={[sheet.row, dt.recommended && sheet.rowSelected, i < DOC_TYPES.length - 1 && { marginBottom: 10 }]}
                onPress={() => handleTypeSelect(dt.type)}
                activeOpacity={0.75}
              >
                <View style={[sheet.iconBox, { backgroundColor: dt.iconBg }]}>
                  {dt.image ? (
                    <Image source={dt.image} style={sheet.iconImage} resizeMode="contain" />
                  ) : (
                    dt.icon && <dt.icon size={18} color={dt.recommended ? '#4F46E5' : '#334155'} />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[sheet.rowLabel, dt.recommended && { color: dt.accent }]}>{dt.label}</Text>
                  <Text style={[sheet.rowDesc, dt.recommended && { color: '#4F46E5' }]}>{dt.desc}</Text>
                </View>
                <ChevronRight size={20} color={dt.recommended ? '#4F46E5' : '#94A3B8'} />
              </TouchableOpacity>
            ))}
            <Text style={sheet.dismiss}>Tap outside to dismiss</Text>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Tab bar */}
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key]
          const isFocused = state.index === index
          const isCreate = route.name === 'CreateTab'

          if (isCreate) {
            return (
              <TouchableOpacity
                key={route.key}
                style={styles.createBtn}
                onPress={() => setShowCreate(true)}
                activeOpacity={0.85}
              >
                <View style={styles.createInner}>
                  <Text style={styles.createIcon}>+</Text>
                </View>
              </TouchableOpacity>
            )
          }

          const label =
            options.tabBarLabel !== undefined
              ? (options.tabBarLabel as string)
              : options.title !== undefined
              ? options.title
              : route.name.replace('Tab', '')

          const iconColor = isFocused ? '#4F46E5' : '#94A3B8'
          return (
            <TouchableOpacity
              key={route.key}
              style={styles.tab}
              onPress={() => { if (!isFocused) navigation.navigate(route.name) }}
              activeOpacity={0.7}
            >
              <TabIcon name={route.name} color={iconColor} />
              <Text style={[styles.tabLabel, isFocused && styles.tabLabelActive]}>{label as string}</Text>
            </TouchableOpacity>
          )
        })}
      </View>
    </>
  )
}

const sheet = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: '#E2E8F0',
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 16,
  },
  sheetTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A', marginBottom: 2 },
  sheetSub: { fontSize: 12, color: '#64748B', marginBottom: 18 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  rowSelected: {
    borderWidth: 2,
    borderColor: '#4F46E5',
    backgroundColor: '#EEF2FF',
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconImage: { width: 22, height: 22 },
  rowLabel: { fontSize: 13, fontWeight: '600', color: '#0F172A', marginBottom: 1 },
  rowDesc: { fontSize: 11, color: '#64748B' },
  dismiss: { fontSize: 11, color: '#94A3B8', textAlign: 'center', marginTop: 14 },
})

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingBottom: 24,
    paddingTop: 8,
    alignItems: 'center',
  },
  tab: { flex: 1, alignItems: 'center', paddingTop: 4, gap: 3 },
  tabLabel: { fontSize: 10, color: '#94A3B8', fontWeight: '500' },
  tabLabelActive: { color: '#4F46E5', fontWeight: '600' },
  createBtn: { flex: 1, alignItems: 'center', justifyContent: 'center', marginTop: -24 },
  createInner: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#4F46E5',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  createIcon: { fontSize: 28, color: '#FFFFFF', lineHeight: 30, fontWeight: '300' },
})

function CreateTabPlaceholder() { return <View /> }

export default function MainTabs() {
  return (
    <Tab.Navigator tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tab.Screen name="HomeTab" component={HomeStack} options={{ tabBarLabel: 'Home' }} />
      <Tab.Screen name="DocumentsTab" component={DocumentsStack} options={{ tabBarLabel: 'Documents' }} />
      <Tab.Screen name="CreateTab" component={CreateTabPlaceholder} options={{ tabBarLabel: 'Create' }} />
      <Tab.Screen name="ClientsTab" component={ClientsStack} options={{ tabBarLabel: 'Clients' }} />
      <Tab.Screen name="SettingsTab" component={SettingsStack} options={{ tabBarLabel: 'Settings' }} />
    </Tab.Navigator>
  )
}
