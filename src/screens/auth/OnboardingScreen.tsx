import React, { useState, useRef } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, FlatList, Dimensions, ListRenderItem } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { AuthStackParams } from '../../navigation/types'

type Props = {
  navigation: NativeStackNavigationProp<AuthStackParams, 'Onboarding'>
}

interface Slide {
  key: string
  title: string
  desc: string
  accent: string
  border: string
  illustration: React.ReactNode
}

const { width: SCREEN_W } = Dimensions.get('window')

function DocIllustration() {
  return (
    <View style={{ width: 48, height: 42, position: 'relative' }}>
      <View style={[i.rect, { left: 0, top: 0, width: 20, height: 4, backgroundColor: '#4F46E5' }]} />
      <View style={[i.rect, { left: 0, top: 8, width: 32, height: 3, backgroundColor: '#C7D2FE' }]} />
      <View style={[i.rect, { left: 0, top: 14, width: 28, height: 3, backgroundColor: '#C7D2FE' }]} />
      <View style={[i.rect, { left: 0, top: 20, width: 30, height: 3, backgroundColor: '#C7D2FE' }]} />
    </View>
  )
}

function ConvertIllustration() {
  return (
    <View style={{ width: 48, height: 42, position: 'relative' }}>
      <View style={[i.rect, { left: 0, top: 0, width: 20, height: 4, backgroundColor: '#10B981' }]} />
      <View style={[i.rect, { left: 0, top: 8, width: 30, height: 3, backgroundColor: '#A7F3D0' }]} />
      <View style={[i.rect, { left: 0, top: 14, width: 24, height: 3, backgroundColor: '#A7F3D0' }]} />
      <View style={{ position: 'absolute', right: 0, bottom: 0, width: 18, height: 18, borderRadius: 9, backgroundColor: '#10B981', alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>✓</Text>
      </View>
    </View>
  )
}

function ShareIllustration() {
  return (
    <View style={{ width: 48, height: 42, alignItems: 'center', justifyContent: 'center', gap: 6 }}>
      <View style={{ width: 32, height: 3, borderRadius: 2, backgroundColor: '#FDE68A' }} />
      <View style={{ width: 24, height: 3, borderRadius: 2, backgroundColor: '#FDE68A' }} />
      <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
        <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#F59E0B' }} />
        <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#4F46E5' }} />
        <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#10B981' }} />
      </View>
    </View>
  )
}

const i = StyleSheet.create({
  rect: { position: 'absolute', borderRadius: 2 },
})

const SLIDES: Slide[] = [
  {
    key: '1',
    title: 'Create in seconds',
    desc: 'Generate professional estimates,\ninvoices and receipts instantly.',
    accent: '#EEF2FF',
    border: '#C7D2FE',
    illustration: <DocIllustration />,
  },
  {
    key: '2',
    title: 'Convert & track',
    desc: 'Turn estimates into invoices,\nmark paid, generate receipts.',
    accent: '#ECFDF5',
    border: '#A7F3D0',
    illustration: <ConvertIllustration />,
  },
  {
    key: '3',
    title: 'Share anywhere',
    desc: 'Download PDF, share via WhatsApp,\nGmail, or any app on your phone.',
    accent: '#FFFBEB',
    border: '#FDE68A',
    illustration: <ShareIllustration />,
  },
]

export default function OnboardingScreen({ navigation }: Props) {
  const [index, setIndex] = useState(0)
  const listRef = useRef<FlatList>(null)

  const handleNext = () => {
    if (index < SLIDES.length - 1) {
      listRef.current?.scrollToIndex({ index: index + 1, animated: true })
      setIndex(index + 1)
    } else {
      navigation.navigate('Register')
    }
  }

  const renderItem: ListRenderItem<Slide> = ({ item }) => (
    <View style={styles.slide}>
      <View style={[styles.illustrationBox, { backgroundColor: item.accent, borderColor: item.border }]}>
        {item.illustration}
      </View>
      <Text style={styles.title}>{item.title}</Text>
      <Text style={styles.desc}>{item.desc}</Text>
    </View>
  )

  return (
    <SafeAreaView style={styles.safe}>
      <FlatList
        ref={listRef}
        data={SLIDES}
        renderItem={renderItem}
        keyExtractor={(s) => s.key}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEnabled={false}
        style={{ flex: 1 }}
      />
      <View style={styles.footer}>
        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <View key={i} style={[styles.dot, i === index && styles.dotActive]} />
          ))}
        </View>
        <TouchableOpacity style={styles.primary} onPress={handleNext}>
          <Text style={styles.primaryText}>{index === SLIDES.length - 1 ? 'Create account' : 'Next'}</Text>
        </TouchableOpacity>
        {index === SLIDES.length - 1 && (
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={styles.loginLink}>
              Already have an account? <Text style={styles.linkAccent}>Log in</Text>
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  slide: {
    width: SCREEN_W,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    gap: 16,
  },
  illustrationBox: {
    width: 100,
    height: 100,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  title: { fontSize: 20, fontWeight: '700', color: '#0F172A', textAlign: 'center', letterSpacing: -0.3 },
  desc: { fontSize: 14, color: '#64748B', textAlign: 'center', lineHeight: 21 },
  footer: { paddingHorizontal: 24, paddingBottom: 16, gap: 12 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#E2E8F0' },
  dotActive: { width: 20, backgroundColor: '#4F46E5' },
  primary: {
    backgroundColor: '#4F46E5',
    borderRadius: 12,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
  loginLink: { fontSize: 13, color: '#64748B', textAlign: 'center' },
  linkAccent: { color: '#4F46E5', fontWeight: '600' },
})
