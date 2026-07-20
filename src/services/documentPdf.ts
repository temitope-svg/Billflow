import Share, { Social } from 'react-native-share'
import Clipboard from '@react-native-clipboard/clipboard'
import { DocumentWithDetails } from '../types/database'
import { symbolFor } from '../constants/currencies'
import { generateDocumentPdf } from './pdfGenerator'
import { setDocumentVisibility } from './documents'
import { enrichDocWithProfileLogo } from '../utils/documentLogo'
import { DateFormatKey } from '../utils/formatDate'
import { publicDocumentUrl } from '../utils/publicSlug'

export const sanitizePdfFileName = (documentNumber: string) =>
  documentNumber.replace(/[^a-zA-Z0-9-_]/g, '_')

const toFileUri = (filePath: string) =>
  filePath.startsWith('file://') ? filePath : `file://${filePath}`

export const buildShareMessage = (doc: DocumentWithDetails): string => {
  const symbol = symbolFor(doc.currency)
  const amount = `${symbol}${doc.total_amount.toLocaleString('en-NG', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`
  return `${doc.document_number} — ${doc.recipient?.name ?? ''} — ${amount}`.trim()
}

export interface SharePdfOptions {
  subject?: string
  message?: string
  saveToFiles?: boolean
}

export const sharePdfFile = async (
  doc: DocumentWithDetails,
  filePath: string,
  options?: SharePdfOptions,
) => {
  const fileName = `${sanitizePdfFileName(doc.document_number)}.pdf`
  await Share.open({
    url: toFileUri(filePath),
    type: 'application/pdf',
    filename: fileName,
    subject: options?.subject ?? doc.document_number,
    message: options?.message,
    saveToFiles: options?.saveToFiles ?? false,
    failOnCancel: false,
  })
}

export const sharePdfToWhatsApp = async (
  doc: DocumentWithDetails,
  filePath: string,
  message?: string,
) => {
  const fileName = `${sanitizePdfFileName(doc.document_number)}.pdf`
  const text = message ?? buildShareMessage(doc)
  try {
    await Share.shareSingle({
      social: Social.Whatsapp,
      url: toFileUri(filePath),
      type: 'application/pdf',
      filename: fileName,
      message: text,
    })
  } catch {
    await sharePdfFile(doc, filePath, { message: text })
  }
}

/**
 * Ensures the document is public, then returns the website `/d/{slug}` URL.
 * Optionally updates local state via `onUpdated`.
 */
export const ensurePublicWebsiteLink = async (
  doc: DocumentWithDetails,
): Promise<{ url: string; doc: DocumentWithDetails }> => {
  if (doc.is_public && doc.public_slug) {
    return { url: publicDocumentUrl(doc.public_slug), doc }
  }

  const { data, error } = await setDocumentVisibility(doc, true)
  if (error || !data) {
    throw error ?? new Error('Could not make document public')
  }

  const updated: DocumentWithDetails = {
    ...doc,
    is_public: true,
    public_slug: (data as { public_slug: string | null }).public_slug,
  }

  if (!updated.public_slug) {
    throw new Error('Could not create public link')
  }

  return { url: publicDocumentUrl(updated.public_slug), doc: updated }
}

export const copyWebsiteLink = async (doc: DocumentWithDetails): Promise<DocumentWithDetails> => {
  const { url, doc: updated } = await ensurePublicWebsiteLink(doc)
  Clipboard.setString(url)
  return updated
}

export const runWithGeneratedPdf = async <T>(
  doc: DocumentWithDetails,
  action: (filePath: string) => Promise<T>,
  dateFormat?: DateFormatKey,
  userId?: string,
): Promise<T> => {
  const resolved = userId ? await enrichDocWithProfileLogo(doc, userId) : doc
  const { filePath } = await generateDocumentPdf(resolved, dateFormat)
  return action(filePath)
}
