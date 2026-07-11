import Share, { Social } from 'react-native-share'
import Clipboard from '@react-native-clipboard/clipboard'
import { DocumentWithDetails } from '../types/database'
import { symbolFor } from '../constants/currencies'
import { generateDocumentPdf } from './pdfGenerator'
import { uploadPdf, getSignedUrl } from './storage'
import { savePdfUrl } from './documents'
import { enrichDocWithProfileLogo } from '../utils/documentLogo'
import { DateFormatKey } from '../utils/formatDate'

const SIGNED_URL_TTL = 604800 // 7 days

export const sanitizePdfFileName = (documentNumber: string) =>
  documentNumber.replace(/[^a-zA-Z0-9-_]/g, '_')

const toFileUri = (filePath: string) =>
  filePath.startsWith('file://') ? filePath : `file://${filePath}`

const readFileAsArrayBuffer = async (filePath: string): Promise<ArrayBuffer> => {
  const res = await fetch(toFileUri(filePath))
  if (!res.ok) throw new Error('Could not read generated PDF')
  return res.arrayBuffer()
}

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

export const createShareableLink = async (
  userId: string,
  doc: DocumentWithDetails,
  filePath: string,
): Promise<string> => {
  const safeName = sanitizePdfFileName(doc.document_number)
  const data = await readFileAsArrayBuffer(filePath)
  const { error: uploadError } = await uploadPdf(userId, safeName, data)
  if (uploadError) throw uploadError

  const { data: signed, error: signError } = await getSignedUrl(
    'pdfs',
    userId,
    `${safeName}.pdf`,
    SIGNED_URL_TTL,
  )
  if (signError || !signed?.signedUrl) {
    throw signError ?? new Error('Could not create share link')
  }

  await savePdfUrl(doc.id, signed.signedUrl)
  return signed.signedUrl
}

export const copyShareableLink = async (
  userId: string,
  doc: DocumentWithDetails,
  filePath: string,
): Promise<string> => {
  const url = await createShareableLink(userId, doc, filePath)
  Clipboard.setString(url)
  return url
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
