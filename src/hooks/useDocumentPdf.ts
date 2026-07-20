import { useCallback, useState } from 'react'
import { DocumentWithDetails } from '../types/database'
import { showAlert } from '../components/AppAlert'
import { useAuth } from './useAuth'
import {
  buildShareMessage,
  copyWebsiteLink,
  runWithGeneratedPdf,
  sharePdfFile,
  sharePdfToWhatsApp,
} from '../services/documentPdf'
import { useDateFormat } from './useDateFormat'

export type ShareBusyAction = 'download' | 'whatsapp' | 'email' | 'share' | 'copy'

const isUserCancel = (error: unknown): boolean => {
  const msg = (error as { message?: string })?.message?.toLowerCase() ?? ''
  return msg.includes('cancel') || msg.includes('did not share')
}

export function useDocumentPdf(
  doc: DocumentWithDetails | null,
  onDocUpdated?: (doc: DocumentWithDetails) => void,
) {
  const { user } = useAuth()
  const { dateFormat } = useDateFormat()
  const [busyAction, setBusyAction] = useState<ShareBusyAction | null>(null)

  const run = useCallback(
    async (action: ShareBusyAction, fn: (filePath: string) => Promise<void>) => {
      if (!doc || busyAction) return
      setBusyAction(action)
      try {
        await runWithGeneratedPdf(doc, fn, dateFormat, user?.id)
      } catch (error) {
        if (!isUserCancel(error)) {
          const message =
            error instanceof Error ? error.message : 'Could not prepare PDF'
          showAlert('Error', message)
        }
      } finally {
        setBusyAction(null)
      }
    },
    [doc, busyAction, dateFormat, user?.id],
  )

  const shareMessage = doc ? buildShareMessage(doc) : ''

  const copyLink = useCallback(async () => {
    if (!doc || busyAction) return

    const doCopy = async () => {
      setBusyAction('copy')
      try {
        const updated = await copyWebsiteLink(doc)
        onDocUpdated?.(updated)
        showAlert('Link copied', 'Website link copied to clipboard.')
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Could not copy link'
        showAlert('Error', message)
      } finally {
        setBusyAction(null)
      }
    }

    if (doc.is_public && doc.public_slug) {
      await doCopy()
      return
    }

    showAlert(
      'Make document public?',
      'Copying a link will make this document public so anyone with the link can view it on the website.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Make public & copy', onPress: () => { void doCopy() } },
      ],
    )
  }, [doc, busyAction, onDocUpdated])

  return {
    busyAction,
    /** True while any share action is in progress (e.g. detail screen single button). */
    busy: busyAction != null,
    downloadPdf: () =>
      run('download', filePath => sharePdfFile(doc!, filePath, { saveToFiles: true })),
    sharePdf: () =>
      run('share', filePath => sharePdfFile(doc!, filePath, { message: shareMessage })),
    shareWhatsApp: () =>
      run('whatsapp', filePath => sharePdfToWhatsApp(doc!, filePath, shareMessage)),
    shareEmail: () =>
      run('email', filePath =>
        sharePdfFile(doc!, filePath, {
          subject: doc!.document_number,
          message: shareMessage,
        }),
      ),
    copyLink,
  }
}
