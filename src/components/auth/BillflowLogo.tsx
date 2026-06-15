import React from 'react'
import { Image } from 'react-native'

interface Props {
  size?: number
}

export default function BillflowLogo({ size = 64 }: Props) {
  return (
    <Image
      source={require('../../assets/logo.jpeg')}
      style={{ width: size, height: size }}
      resizeMode="contain"
    />
  )
}
