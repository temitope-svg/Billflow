import { NavigationProp } from '@react-navigation/native'
import {
  CreateStackParams,
  DocumentsStackParams,
  MainTabParams,
  RootStackParams,
} from './types'

type RootNav = NavigationProp<RootStackParams>
type TabNav = NavigationProp<MainTabParams>
type DocsNav = NavigationProp<DocumentsStackParams>

/** Settings stack with home under BusinessProfile so Back returns to Settings, not Home. */
const businessProfileStackState = {
  routes: [{ name: 'SettingsHome' as const }, { name: 'BusinessProfile' as const }],
  index: 1,
}

export const navigateToCreateFlow = <S extends keyof CreateStackParams>(
  navigation: RootNav,
  screen: S,
  params: CreateStackParams[S],
) => {
  navigation.navigate('CreateFlow', { screen, params })
}

export const navigateToMainTab = <S extends keyof MainTabParams>(
  navigation: RootNav,
  screen: S,
  params?: MainTabParams[S],
) => {
  navigation.navigate('Main', { screen, params })
}

export const navigateToDocumentDetail = (
  navigation: TabNav | DocsNav,
  documentId: string,
) => {
  navigation.navigate('DocumentsTab', {
    screen: 'DocumentDetail',
    params: { documentId },
  })
}

/** Open Business Profile with Settings home beneath it (from Main tabs). */
export const navigateToBusinessProfile = (navigation: TabNav) => {
  navigation.navigate('SettingsTab', {
    state: businessProfileStackState,
  })
}

/** Open Business Profile from root (e.g. after closing CreateFlow). */
export const navigateRootToBusinessProfile = (navigation: RootNav) => {
  navigation.navigate('Main', {
    screen: 'SettingsTab',
    params: { state: businessProfileStackState },
  })
}
