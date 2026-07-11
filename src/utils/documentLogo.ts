import { DocumentSender, DocumentWithDetails, UserProfile } from '../types/database'
import { getProfile } from '../services/profile'

// Older documents converted from an estimate never got a document_sender row
// (clone_document_children doesn't copy it), so fall back to the live profile
// for both business info and logo when rendering those.
const senderFromProfile = (
  profile: UserProfile,
  existing: DocumentSender | null,
): DocumentSender => ({
  id: existing?.id ?? 'profile-fallback',
  document_id: existing?.document_id ?? '',
  business_name: existing?.business_name ?? profile.business_name ?? '',
  logo_url: existing?.logo_url ?? profile.logo_url ?? null,
  address: existing?.address ?? profile.address ?? null,
  phone: existing?.phone ?? profile.phone ?? null,
  email: existing?.email ?? profile.email ?? '',
  tax_id: existing?.tax_id ?? profile.tax_id ?? null,
  signature_url: existing?.signature_url ?? profile.signature_url ?? null,
})

/** Avoid broken-image icon when no logo is set. */
export const TRANSPARENT_PIXEL =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'

export const resolveLogoUrl = (url: string | null | undefined): string => {
  const trimmed = url?.trim()
  return trimmed || TRANSPARENT_PIXEL
}

// Remote images loaded via <img src="https://..."> render inconsistently inside
// the WebView preview and the html-to-pdf renderer (timing, ATS, cache). Fetching
// the bytes and inlining them as a data URI removes that whole class of problems.
export const toDataUri = async (url: string): Promise<string | null> => {
  try {
    const res = await fetch(url)
    if (!res.ok) return null
    const blob = await res.blob()
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader()
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null)
      reader.onerror = () => resolve(null)
      reader.readAsDataURL(blob)
    })
  } catch {
    return null
  }
}

/**
 * Ensure the document renders with the latest business identity: fills in a
 * sender from the profile when one is missing (converted docs), and inlines the
 * logo as a data URI for reliable rendering in the WebView preview and PDF.
 */
export const enrichDocWithProfileLogo = async (
  doc: DocumentWithDetails,
  userId: string,
): Promise<DocumentWithDetails> => {
  const { data } = await getProfile(userId)
  const profile = data as UserProfile | null

  // No profile and no existing sender — nothing we can do.
  if (!profile && !doc.sender) return doc

  const sender = profile ? senderFromProfile(profile, doc.sender) : doc.sender!
  const profileLogo = profile?.logo_url?.trim()
  const logo = profileLogo || sender.logo_url?.trim()

  if (!logo) return { ...doc, sender }

  // Already a data URI — nothing to fetch.
  if (logo.startsWith('data:')) {
    return { ...doc, sender: { ...sender, logo_url: logo } }
  }

  const dataUri = await toDataUri(logo)
  return { ...doc, sender: { ...sender, logo_url: dataUri ?? logo } }
}
