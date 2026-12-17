const dateFmt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
const shortFmt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })

export function formatDate(d: Date, short = false) {
  return (short ? shortFmt : dateFmt).format(d)
}

/** Untuk pencarian: huruf kecil tanpa diakritik. */
export function normalize(s: string) {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
}

export function toggleFullscreen() {
  const d = document as Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => void }
  const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void }
  if (document.fullscreenElement || d.webkitFullscreenElement) {
    ;(document.exitFullscreen?.() ?? d.webkitExitFullscreen?.())?.catch?.(() => {})
  } else {
    const r = el.requestFullscreen?.() ?? el.webkitRequestFullscreen?.()
    if (r && typeof (r as Promise<void>).catch === 'function') (r as Promise<void>).catch(() => {})
  }
}

export function fullscreenSupported() {
  const d = document as Document & { webkitFullscreenEnabled?: boolean }
  return Boolean(document.fullscreenEnabled || d.webkitFullscreenEnabled)
}
