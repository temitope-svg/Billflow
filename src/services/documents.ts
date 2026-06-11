import { supabase } from '../lib/supabase'
import {
  DocumentType,
  DocumentStatus,
  Database,
} from '../types/database'

type DocumentInsert = Database['public']['Tables']['documents']['Insert']
type DocumentUpdate = Database['public']['Tables']['documents']['Update']
type SenderInsert = Database['public']['Tables']['document_sender']['Insert']
type RecipientInsert = Database['public']['Tables']['document_recipient']['Insert']
type LineItemInsert = Database['public']['Tables']['line_items']['Insert']
type BankDetailsInsert = Database['public']['Tables']['bank_details']['Insert']

// ── Queries ──────────────────────────────────────────────────

export const getDocuments = (
  userId: string,
  filters?: { type?: DocumentType; status?: DocumentStatus },
) => {
  let query = supabase
    .from('documents')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (filters?.type) query = query.eq('document_type', filters.type)
  if (filters?.status) query = query.eq('status', filters.status)

  return query
}

export const getDocumentWithDetails = (documentId: string) =>
  supabase
    .from('documents')
    .select(`
      *,
      template:templates(*),
      sender:document_sender(*),
      recipient:document_recipient(*),
      line_items(*),
      bank_details(*)
    `)
    .eq('id', documentId)
    .single()

// ── Document number ──────────────────────────────────────────

export const getNextDocumentNumber = (userId: string, type: DocumentType) =>
  supabase.rpc('get_next_document_number', { p_user_id: userId, p_type: type })

// ── Create ───────────────────────────────────────────────────

export interface CreateDocumentPayload {
  document: Omit<DocumentInsert, 'document_number'>
  sender: Omit<SenderInsert, 'document_id'>
  recipient: Omit<RecipientInsert, 'document_id'>
  lineItems: Omit<LineItemInsert, 'document_id'>[]
  bankDetails?: Omit<BankDetailsInsert, 'document_id'>
}

export const createDocument = async (payload: CreateDocumentPayload) => {
  const { document, sender, recipient, lineItems, bankDetails } = payload

  // 1. Get next document number atomically
  const { data: docNumber, error: numErr } = await getNextDocumentNumber(
    document.user_id,
    document.document_type,
  )
  if (numErr) return { data: null, error: numErr }

  // 2. Insert document
  const { data: doc, error: docErr } = await supabase
    .from('documents')
    .insert({ ...document, document_number: docNumber! })
    .select()
    .single()
  if (docErr) return { data: null, error: docErr }

  const docId = doc.id

  // 3. Insert related rows in parallel
  const inserts: Promise<unknown>[] = [
    supabase.from('document_sender').insert({ ...sender, document_id: docId }),
    supabase.from('document_recipient').insert({ ...recipient, document_id: docId }),
    supabase.from('line_items').insert(lineItems.map(item => ({ ...item, document_id: docId }))),
  ]
  if (bankDetails) {
    inserts.push(supabase.from('bank_details').insert({ ...bankDetails, document_id: docId }))
  }

  const results = await Promise.all(inserts)
  const insertError = results.find((r: any) => r.error)
  if (insertError) return { data: null, error: (insertError as any).error }

  return { data: doc, error: null }
}

// ── Convert (Estimate → Invoice → Receipt) ───────────────────

export const convertDocument = async (
  parentId: string,
  newDocument: Omit<DocumentInsert, 'document_number'>,
) => {
  // 1. Get next number for new type
  const { data: docNumber, error: numErr } = await getNextDocumentNumber(
    newDocument.user_id,
    newDocument.document_type,
  )
  if (numErr) return { data: null, error: numErr }

  // 2. Insert new document
  const { data: doc, error: docErr } = await supabase
    .from('documents')
    .insert({ ...newDocument, document_number: docNumber!, parent_id: parentId })
    .select()
    .single()
  if (docErr) return { data: null, error: docErr }

  // 3. Clone children (line_items, recipient, bank_details) via DB function
  const { error: cloneErr } = await supabase.rpc('clone_document_children', {
    p_parent_id: parentId,
    p_new_id: doc.id,
  })
  if (cloneErr) return { data: null, error: cloneErr }

  return { data: doc, error: null }
}

// ── Update ───────────────────────────────────────────────────

export const updateDocument = (documentId: string, updates: DocumentUpdate) =>
  supabase
    .from('documents')
    .update(updates)
    .eq('id', documentId)
    .select()
    .single()

export const markDocumentPaid = (
  documentId: string,
  paidDate: string,
  paymentMethod: string,
  paymentReference?: string,
) =>
  updateDocument(documentId, {
    status: 'paid',
    paid_date: paidDate,
    payment_method: paymentMethod,
    payment_reference: paymentReference ?? null,
  })

export const savePdfUrl = (documentId: string, pdfUrl: string) =>
  updateDocument(documentId, { pdf_url: pdfUrl })

// ── Delete ───────────────────────────────────────────────────

export const deleteDocument = (documentId: string) =>
  supabase.from('documents').delete().eq('id', documentId)

// ── Clients (derived from recipients) ────────────────────────

export const getClients = (userId: string) =>
  supabase
    .from('document_recipient')
    .select('name, email, phone, document_id, documents!inner(user_id)')
    .eq('documents.user_id', userId)
    .order('name')

// ── Dashboard queries ─────────────────────────────────────────

export const getRecentDocuments = (userId: string, limit = 5) =>
  supabase
    .from('documents')
    .select(`
      id, document_number, document_type, status, total_amount, currency, issue_date,
      recipient:document_recipient(name)
    `)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit)

export const getMonthlyStats = (userId: string) => {
  const now = new Date()
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    .toISOString()
    .split('T')[0]
  return supabase
    .from('documents')
    .select('document_type, status, total_amount')
    .eq('user_id', userId)
    .gte('issue_date', startOfMonth)
}

// ── Templates ────────────────────────────────────────────────

export const getTemplates = (type: DocumentType) =>
  supabase
    .from('templates')
    .select('*')
    .eq('document_type', type)
    .eq('is_active', true)
    .order('sort_order')
