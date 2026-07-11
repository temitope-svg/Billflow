import { DocumentStatus, DocumentType } from '../types/database'

export type DisplayStatus = 'draft' | 'sent' | 'paid' | 'overdue' | 'issued' | 'cancelled'

export interface StatusBadgeStyle {
  bg: string
  text: string
  label: string
}

export const STATUS_BADGE: Record<DisplayStatus, StatusBadgeStyle> = {
  draft:     { bg: '#F1F5F9', text: '#64748B', label: 'Draft' },
  sent:      { bg: '#EEF2FF', text: '#4F46E5', label: 'Sent' },
  paid:      { bg: '#D1FAE5', text: '#065F46', label: 'Paid' },
  overdue:   { bg: '#FEE2E2', text: '#991B1B', label: 'Overdue' },
  issued:    { bg: '#D1FAE5', text: '#065F46', label: 'Issued' },
  cancelled: { bg: '#F1F5F9', text: '#94A3B8', label: 'Cancelled' },
}

const isPastDue = (dueDate: string): boolean => {
  const due = new Date(`${dueDate}T23:59:59`)
  return !Number.isNaN(due.getTime()) && due < new Date()
}

/** Maps stored status to what we show — overdue is computed for sent invoices past due date. */
export const getDisplayStatus = (doc: {
  document_type: DocumentType
  status: DocumentStatus
  due_date?: string | null
}): DisplayStatus => {
  if (
    doc.document_type === 'invoice' &&
    doc.status === 'sent' &&
    doc.due_date &&
    isPastDue(doc.due_date)
  ) {
    return 'overdue'
  }

  if (doc.status === 'cancelled') return 'cancelled'
  if (doc.status === 'paid') return 'paid'
  if (doc.status === 'issued') return 'issued'
  if (doc.status === 'draft') return 'draft'

  return 'sent'
}

export const getStatusBadge = (doc: {
  document_type: DocumentType
  status: DocumentStatus
  due_date?: string | null
}): StatusBadgeStyle => STATUS_BADGE[getDisplayStatus(doc)]
