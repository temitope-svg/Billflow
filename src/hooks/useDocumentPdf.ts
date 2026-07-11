import { useCallback, useState } from 'react'
import { DocumentWithDetails } from '../types/database'
import { showAlert } from '../components/AppAlert'
import { useAuth } from './useAuth'
import {
  buildShareMessage,
  copyShareableLink,
  runWithGeneratedPdf,
  sharePdfFile,
  sharePdfToWhatsApp,
} from '../services/documentPdf'
import { useDateFormat } from './useDateFormat'

const isUserCancel = (error: unknown): boolean => {
  const msg = (error as { message?: string })?.message?.toLowerCase() ?? ''
  return msg.includes('cancel') || msg.includes('did not share')
}

export function useDocumentPdf(doc: DocumentWithDetails | null) {
  const { user } = useAuth()
  const { dateFormat } = useDateFormat()
  const [busy, setBusy] = useState(false)

  const run = useCallback(
    async (action: (filePath: string) => Promise<void>) => {
      if (!doc || busy) return
      setBusy(true)
      try {
        await runWithGeneratedPdf(doc, action, dateFormat, user?.id)
      } catch (error) {
        if (!isUserCancel(error)) {
          const message =
            error instanceof Error ? error.message : 'Could not prepare PDF'
          showAlert('Error', message)
        }
      } finally {
        setBusy(false)
      }
    },
    [doc, busy, dateFormat],
  )

  const shareMessage = doc ? buildShareMessage(doc) : ''

  return {
    busy,
    downloadPdf: () =>
      run(filePath => sharePdfFile(doc!, filePath, { saveToFiles: true })),
    sharePdf: () =>
      run(filePath => sharePdfFile(doc!, filePath, { message: shareMessage })),
    shareWhatsApp: () =>
      run(filePath => sharePdfToWhatsApp(doc!, filePath, shareMessage)),
    shareEmail: () =>
      run(filePath =>
        sharePdfFile(doc!, filePath, {
          subject: doc!.document_number,
          message: shareMessage,
        }),
      ),
    copyLink: () =>
      run(async filePath => {
        if (!user) throw new Error('You must be signed in to create a share link')
        await copyShareableLink(user.id, doc!, filePath)
        showAlert(
          'Link copied',
          'Shareable link copied to clipboard. Expires in 7 days.',
        )
      }),
  }
}
