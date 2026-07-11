import React, { useEffect, useRef } from 'react'
import { View, Animated, Easing, StyleSheet, StyleProp, ViewStyle } from 'react-native'

// Ported from the Uiverse.io "alexruix" CSS bouncing-ball loader — a ball
// hops in place while a trail of steps cascades in behind it, looping.
const BALL_COLOR = '#4F46E5'
const STEP_COLOR = '#E2E8F0'
const STEP_COUNT = 3

type Props = {
  // Scales the loader down/up from its natural 120×90 footprint.
  size?: number
  // Applied to the centering wrapper — pass `{ flex: 1 }` to drop this in
  // as a direct replacement for `<ActivityIndicator style={{ flex: 1 }} />`.
  style?: StyleProp<ViewStyle>
}

export default function Loader({ size = 0.7, style }: Props) {
  const bounce = useRef(new Animated.Value(0)).current
  const steps = useRef(Array.from({ length: STEP_COUNT }, () => new Animated.Value(0))).current

  useEffect(() => {
    const bounceLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(bounce, { toValue: 1, duration: 500, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(bounce, { toValue: 0, duration: 500, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    )
    bounceLoop.start()

    const stepLoops = steps.map((v, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 180),
          Animated.timing(v, { toValue: 1, duration: 260, easing: Easing.out(Easing.ease), useNativeDriver: true }),
          Animated.timing(v, { toValue: 0, duration: 260, easing: Easing.in(Easing.ease), useNativeDriver: true }),
          Animated.delay((STEP_COUNT - 1 - i) * 180),
        ]),
      ),
    )
    stepLoops.forEach(loop => loop.start())

    return () => {
      bounceLoop.stop()
      stepLoops.forEach(loop => loop.stop())
    }
  }, [bounce, steps])

  const translateY = bounce.interpolate({ inputRange: [0, 1], outputRange: [0, -70] })
  const scaleY = bounce.interpolate({ inputRange: [0, 0.4, 0.6, 1], outputRange: [0.7, 1.2, 1, 1] })
  const scaleX = bounce.interpolate({ inputRange: [0, 0.4, 0.6, 1], outputRange: [1, 0.8, 1, 1] })

  return (
    <View style={[styles.outer, style]}>
      <View style={[styles.container, { transform: [{ scale: size }] }]}>
        <Animated.View style={[styles.ball, { transform: [{ translateY }, { scaleY }, { scaleX }] }]} />
        {steps.map((v, i) => (
          <Animated.View
            key={i}
            style={[
              styles.step,
              {
                right: i * 35,
                top: i * 22,
                opacity: v,
                transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }],
              },
            ]}
          />
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  outer: { alignItems: 'center', justifyContent: 'center' },
  container: { width: 120, height: 90 },
  ball: {
    position: 'absolute',
    bottom: 30,
    left: 50,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: BALL_COLOR,
  },
  step: {
    position: 'absolute',
    height: 7,
    width: 45,
    borderRadius: 4,
    backgroundColor: STEP_COLOR,
  },
})
