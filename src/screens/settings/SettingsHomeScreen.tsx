import React, { useEffect, useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import {
  Building2,
  PenLine,
  Palette,
  SlidersHorizontal,
  User,
  LogOut,
  ChevronRight,
  LucideIcon,
} from 'lucide-react-native'
import { SettingsStackParams } from '../../navigation/types'
import { useAuth } from '../../hooks/useAuth'
import { getProfile } from '../../services/profile'
import { supabase } from '../../lib/supabase'
import { showAlert } from '../../components/AppAlert'
import { UserProfile } from '../../types/database'
import Loader from '../../components/Loader'
import { clearProfilePromptForLogin } from '../../utils/profilePrompt'

type Props = {
  navigation: NativeStackNavigationProp<SettingsStackParams, 'SettingsHome'>
}

interface NavRow {
  icon: LucideIcon
  label: string
  sub?: string
  screen?: keyof SettingsStackParams
  onPress?: () => void
  danger?: boolean
}

const AVATAR_COLORS = ['#4F46E5', '#10B981', '#F59E0B', '#E11D48', '#7C3AED']
const colorFor = (name: string) => {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) & 0xffffffff
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length]
}

export default function SettingsHomeScreen({ navigation }: Props) {
  const { user } = useAuth()
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [avatarLoadFailed, setAvatarLoadFailed] = useState(false)

  useEffect(() => {
    if (!user) return
    getProfile(user.id).then(({ data }) => {
      if (data) setProfile(data as unknown as UserProfile)
      setLoading(false)
    })
  }, [user])

  const displayName = user?.user_metadata?.full_name
    || profile?.business_name
    || user?.email?.split('@')[0]
    || 'User'
  const email = user?.email ?? ''
  const avatarUrl = user?.user_metadata?.avatar_url ?? null
  const initial = displayName.charAt(0).toUpperCase()
  const avatarColor = colorFor(displayName)

  const handleSignOut = () => {
    showAlert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: () => {
          if (user) clearProfilePromptForLogin(user.id)
          void supabase.auth.signOut()
        },
      },
    ])
  }

  const SECTIONS: { title: string; rows: NavRow[] }[] = [
    {
      title: 'BUSINESS',
      rows: [
        { icon: Building2, label: 'Business profile', sub: 'Name, address, logo', screen: 'BusinessProfile' },
        { icon: PenLine, label: 'Signature', sub: 'Set up your signature', screen: 'SignatureSetup' },
        { icon: Palette, label: 'Templates', sub: 'Browse invoice designs', screen: 'TemplateManager' },
      ],
    },
    {
      title: 'APP',
      rows: [
        { icon: SlidersHorizontal, label: 'Preferences', sub: 'Currency, VAT, date format', screen: 'Preferences' },
      ],
    },
    {
      title: 'ACCOUNT',
      rows: [
        { icon: User, label: 'Account settings', sub: 'Email, password', screen: 'AccountSettings' },
        { icon: LogOut, label: 'Sign out', onPress: handleSignOut, danger: true },
      ],
    },
  ]

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.header}>
        <Text style={s.title}>Settings</Text>
      </View>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Profile card */}
        {loading ? (
          <Loader size={0.5} style={{ marginVertical: 24 }} />
        ) : (
          <TouchableOpacity
            style={s.profileCard}
            activeOpacity={0.8}
            onPress={() => navigation.navigate('AccountSettings')}
          >
            {avatarUrl && !avatarLoadFailed ? (
              <Image
                source={{ uri: avatarUrl }}
                style={s.avatar}
                resizeMode="cover"
                onError={() => setAvatarLoadFailed(true)}
              />
            ) : (
              <View style={[s.avatar, { backgroundColor: avatarColor }]}>
                <Text style={s.avatarText}>{initial}</Text>
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={s.profileName}>{displayName}</Text>
              <Text style={s.profileEmail}>{email}</Text>
            </View>
            <ChevronRight size={18} color="#CBD5E1" />
          </TouchableOpacity>
        )}

        {/* Nav sections */}
        {SECTIONS.map(section => (
          <View key={section.title}>
            <Text style={s.sectionTitle}>{section.title}</Text>
            <View style={s.sectionCard}>
              {section.rows.map((row, idx) => (
                <View key={row.label}>
                  {idx > 0 && <View style={s.divider} />}
                  <TouchableOpacity
                    style={s.navRow}
                    activeOpacity={0.7}
                    onPress={row.onPress ?? (() => row.screen && navigation.navigate(row.screen))}
                  >
                    <View style={[s.rowIcon, row.danger && { backgroundColor: '#FEE2E2' }]}>
                      <row.icon size={18} color={row.danger ? '#DC2626' : '#475569'} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[s.rowLabel, row.danger && { color: '#DC2626' }]}>{row.label}</Text>
                      {row.sub && <Text style={s.rowSub}>{row.sub}</Text>}
                    </View>
                    {!row.danger && <ChevronRight size={18} color="#CBD5E1" />}
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          </View>
        ))}

        {/* App version & legal */}
        <Text style={s.version}>Billflow v0.0.1</Text>
        <View style={s.legalRow}>
          <Text style={s.legalText} onPress={() => navigation.navigate('Privacy')}>
            Privacy Policy
          </Text>
          <Text style={s.legalSep}> - </Text>
          <Text style={s.legalText} onPress={() => navigation.navigate('Terms')}>
            Terms & Conditions
          </Text>
        </View>

        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  )
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  title: { fontSize: 22, fontWeight: '700', color: '#0F172A' },
  scroll: { padding: 16, gap: 6 },
  profileCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 20, fontWeight: '700', color: '#FFFFFF' },
  profileName: { fontSize: 15, fontWeight: '600', color: '#0F172A', marginBottom: 2 },
  profileEmail: { fontSize: 12, color: '#64748B' },
  sectionTitle: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.8,
    marginTop: 12,
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  divider: { height: 1, backgroundColor: '#F1F5F9', marginHorizontal: 14 },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: { fontSize: 14, fontWeight: '500', color: '#0F172A', marginBottom: 1 },
  rowSub: { fontSize: 11, color: '#94A3B8' },
  version: { textAlign: 'center', fontSize: 11, color: '#CBD5E1', marginTop: 20 },
  legalRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
    paddingHorizontal: 16,
  },
  legalText: { fontSize: 11, color: '#4F46E5', fontWeight: '500' },
  legalSep: { fontSize: 11, color: '#000000', fontWeight: '500' },
})
