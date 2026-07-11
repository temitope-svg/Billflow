import { NavigatorScreenParams } from '@react-navigation/native'
import { DocumentType } from '../types/database'

export type AuthStackParams = {
  Splash: undefined
  Onboarding: undefined
  Login: undefined
  Register: undefined
  ForgotPassword: undefined
  Terms: undefined
  Privacy: undefined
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
  ClientDetail: { clientId: string }
  ClientForm: { clientId?: string }
}

export type SettingsStackParams = {
  SettingsHome: undefined
  BusinessProfile: undefined
  SignatureSetup: undefined
  Preferences: undefined
  AccountSettings: undefined
  TemplateManager: undefined
  Terms: undefined
  Privacy: undefined
}

export type CreateStackParams = {
  TemplatePicker: {
    documentType: DocumentType
    parentId?: string
    // Present when re-picking a template for an already-created document
    // (e.g. from the Preview screen) rather than starting a new one.
    documentId?: string
    currentTemplateId?: string
    // Present when starting a document from a client's page — pre-fills
    // the client on the details screen.
    clientId?: string
  }
  DocumentDetails: {
    templateId: string
    documentType: DocumentType
    parentId?: string
    clientId?: string
    // Present when editing an existing document rather than starting a new
    // one — the form loads that document's data and saves back onto it.
    editDocumentId?: string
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
