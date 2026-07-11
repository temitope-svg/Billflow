import { LinkingOptions } from '@react-navigation/native'
import { linkingPrefixes } from '../constants/deepLinking'
import { RootStackParams } from './types'

export const linking: LinkingOptions<RootStackParams> = {
  prefixes: linkingPrefixes,
  config: {
    screens: {
      Main: {
        screens: {
          HomeTab: 'home',
          DocumentsTab: 'documents',
          ClientsTab: 'clients',
          SettingsTab: 'settings',
        },
      },
    },
  },
}
