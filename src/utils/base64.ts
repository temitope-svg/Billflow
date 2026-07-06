const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

// React Native's fetch() doesn't reliably handle data: URIs (native networking
// layer, not a browser) — decode base64 payloads directly instead.
export const base64ToArrayBuffer = (base64: string): ArrayBuffer => {
  const clean = base64.replace(/=+$/, '')
  const bytes: number[] = []

  for (let i = 0; i < clean.length; i += 4) {
    const c0 = CHARS.indexOf(clean[i])
    const c1 = CHARS.indexOf(clean[i + 1])
    const c2 = clean[i + 2] !== undefined ? CHARS.indexOf(clean[i + 2]) : -1
    const c3 = clean[i + 3] !== undefined ? CHARS.indexOf(clean[i + 3]) : -1

    bytes.push((c0 << 2) | (c1 >> 4))
    if (c2 >= 0) bytes.push(((c1 & 15) << 4) | (c2 >> 2))
    if (c3 >= 0) bytes.push(((c2 & 3) << 6) | c3)
  }

  return new Uint8Array(bytes).buffer
}

export const dataUrlToArrayBuffer = (dataUrl: string): ArrayBuffer => {
  const base64 = dataUrl.split(',')[1] ?? ''
  return base64ToArrayBuffer(base64)
}
