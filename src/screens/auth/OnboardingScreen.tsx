import React, { useState, useRef } from 'react'
import {
  View, Text, ImageBackground, TouchableOpacity,
  StyleSheet, FlatList, Dimensions, ListRenderItem,
} from 'react-native'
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
  image: ReturnType<typeof require>
}

const { width: SCREEN_W } = Dimensions.get('window')

const SLIDES: Slide[] = [
  {
    key: '1',
    title: 'Create in seconds',
    desc: 'Generate professional estimates, invoices and receipts instantly.',
    image: require('../../assets/onboarding1.png'),
  },
  {
    key: '2',
    title: 'Convert & track',
    desc: 'Turn estimates into invoices, mark paid, generate receipts.',
    image: require('../../assets/onboarding2.png'),
  },
  {
    key: '3',
    title: 'Share anywhere',
    desc: 'Download PDF, share via WhatsApp, Gmail, or any app on your phone.',
    image: require('../../assets/onboarding3.png'),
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
    <ImageBackground
      source={item.image}
      style={styles.slide}
      resizeMode="cover"
    >
      <View style={styles.fade} pointerEvents="none" />
      <View style={styles.textBlock}>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.desc}>{item.desc}</Text>
      </View>
    </ImageBackground>
  )

  return (
    <View style={styles.container}>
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

      <SafeAreaView edges={['bottom']} style={styles.footer}>
        <View style={styles.dots}>
          {SLIDES.map((_, idx) => (
            <View
              key={idx}
              style={[
                styles.dot,
                idx === index && styles.dotActive,
              ]}
            />
          ))}
        </View>

        <TouchableOpacity
          style={styles.primary}
          activeOpacity={0.85}
          onPress={handleNext}
        >
          <Text style={styles.primaryText}>
            {index === SLIDES.length - 1 ? 'Create account' : 'Next'}
          </Text>
        </TouchableOpacity>

        {index === SLIDES.length - 1 && (
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={styles.loginLink}>
              Already have an account?{' '}
              <Text style={styles.linkAccent}>Log in</Text>
            </Text>
          </TouchableOpacity>
        )}
      </SafeAreaView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  slide: {
    width: SCREEN_W,
    flex: 1,
    justifyContent: 'flex-end',
  },
  fade: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 100,
    backgroundColor: 'rgba(255,255,255,0.82)',
  },
  textBlock: {
    paddingHorizontal: 32,
    paddingBottom: 10,
    gap: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.4,
  },
  desc: {
    fontSize: 14,
    color: '#64748B',
    lineHeight: 22,
  },
  footer: {
    backgroundColor: '#fff',
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 8,
    gap: 12,
  },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#E2E8F0' },
  dotActive: { width: 24, backgroundColor: '#5B50E7' },
  primary: {
    backgroundColor: '#5B50E7',
    borderRadius: 12,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
  loginLink: { fontSize: 13, color: '#64748B', textAlign: 'center' },
  linkAccent: { color: '#5B50E7', fontWeight: '600' },
})
