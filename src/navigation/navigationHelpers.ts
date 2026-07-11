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
