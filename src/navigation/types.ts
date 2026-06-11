import { NavigatorScreenParams } from '@react-navigation/native'
import { DocumentType } from '../types/database'

export type AuthStackParams = {
  Splash: undefined
  Onboarding: undefined
  Login: undefined
  Register: undefined
  ForgotPassword: undefined
}

export type HomeStackParams = {
  Dashboard: undefined
}

export type DocumentsStackParams = {
  DocumentsList: undefined
  DocumentDetail: { documentId: string }
}

export type ClientsStackParams = {
  ClientsList: undefined
}

export type SettingsStackParams = {
  SettingsHome: undefined
  BusinessProfile: undefined
  SignatureSetup: undefined
  Preferences: undefined
  AccountSettings: undefined
  TemplateManager: undefined
}

export type CreateStackParams = {
  TemplatePicker: { documentType: DocumentType; parentId?: string }
  DocumentDetails: {
    templateId: string
    documentType: DocumentType
    parentId?: string
  }
  DocumentPreview: { documentId: string }
  DocumentSaved: { documentId: string; documentType: DocumentType }
  MarkPaidConfirm: { documentId: string }
}

export type MainTabParams = {
  HomeTab: NavigatorScreenParams<HomeStackParams>
  DocumentsTab: NavigatorScreenParams<DocumentsStackParams>
  CreateTab: undefined
  ClientsTab: NavigatorScreenParams<ClientsStackParams>
  SettingsTab: NavigatorScreenParams<SettingsStackParams>
}

export type RootStackParams = {
  Main: NavigatorScreenParams<MainTabParams>
  CreateFlow: NavigatorScreenParams<CreateStackParams>
}
