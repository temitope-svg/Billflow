import React from 'react'
import { View } from 'react-native'
import Svg, { Rect } from 'react-native-svg'

interface Props {
  size?: number
}

const BRAND = '#5B50E7'

export default function BillflowLogo({ size = 64 }: Props) {
  const radius = size * 0.22
  const inner = size * 0.58

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        backgroundColor: BRAND,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Svg width={inner} height={inner} viewBox="0 0 14 14" fill="none">
        <Rect x="1" y="1" width="4" height="6" rx="1" fill="white" opacity={0.95} />
        <Rect x="8" y="1" width="4" height="3.5" rx="1" fill="white" opacity={0.7} />
        <Rect x="8" y="6" width="4" height="5.5" rx="1" fill="white" opacity={0.85} />
        <Rect x="1" y="9" width="4" height="3.5" rx="1" fill="white" opacity={0.55} />
      </Svg>
    </View>
  )
}
