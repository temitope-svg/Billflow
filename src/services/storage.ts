import { supabase } from '../lib/supabase'

type Bucket = 'logos' | 'signatures' | 'pdfs'

// Files are stored under {userId}/{filename} so RLS folder policy matches
const buildPath = (userId: string, filename: string) => `${userId}/${filename}`

export const uploadFile = async (
  bucket: Bucket,
  userId: string,
  filename: string,
  data: ArrayBuffer | Uint8Array,
  contentType: string,
) => {
  const path = buildPath(userId, filename)
  const { data: result, error } = await supabase.storage
    .from(bucket)
    .upload(path, data, { contentType, upsert: true })
  if (error) return { url: null, error }

  const { data: { publicUrl } } = supabase.storage.from(bucket).getPublicUrl(path)
  return { url: publicUrl, error: null }
}

export const uploadLogo = (userId: string, data: ArrayBuffer, contentType: string) =>
  uploadFile('logos', userId, 'logo.png', data, contentType)

export const uploadSignature = (userId: string, data: ArrayBuffer) =>
  uploadFile('signatures', userId, 'signature.png', data, 'image/png')

export const uploadPdf = (userId: string, documentNumber: string, data: ArrayBuffer) =>
  uploadFile('pdfs', userId, `${documentNumber}.pdf`, data, 'application/pdf')

export const getSignedUrl = async (bucket: Bucket, userId: string, filename: string, expiresIn = 604800) => {
  const path = buildPath(userId, filename)
  return supabase.storage.from(bucket).createSignedUrl(path, expiresIn)
}

export const deleteFile = (bucket: Bucket, userId: string, filename: string) =>
  supabase.storage.from(bucket).remove([buildPath(userId, filename)])
