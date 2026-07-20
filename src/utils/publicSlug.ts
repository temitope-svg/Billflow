import { WEB_APP_URL } from '../config/env'

export const buildPublicSlug = (documentNumber: string, documentId: string): string => {
  const base = documentNumber
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return `${base}-${documentId.slice(0, 4)}`
}

export const publicDocumentUrl = (slug: string): string =>
  `${WEB_APP_URL.replace(/\/$/, '')}/d/${slug}`
