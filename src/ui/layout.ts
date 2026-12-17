/** Ukuran tata letak yang dipakai CSS dan kamera bersama-sama. */
export const DESKTOP_MIN = 900

export function isDesktop(w: number) {
  return w >= DESKTOP_MIN
}

export function panelWidth(w: number) {
  return Math.min(420, Math.round(w * 0.36))
}

/** Tinggi lembar bawah (HP) dalam keadaan normal. */
export function sheetHeight(h: number) {
  return Math.round(h * 0.52)
}

const RAIL = 200
const MOBILE_TOP = 60
const MOBILE_BOTTOM = 132

interface LayoutState {
  focus: string | null
  panelOpen: boolean
  sheetExpanded: boolean
  uiHidden: boolean
  tour: { active: boolean }
}

/**
 * Pergeseran pusat pandang (piksel) supaya benda yang difokuskan berada di
 * tengah area yang tidak tertutup panel.
 */
export function layoutFor(w: number, h: number, s: LayoutState) {
  if (s.uiHidden) return { x: 0, y: 0 }
  if (isDesktop(w)) {
    if (s.focus && s.panelOpen) return { x: (panelWidth(w) + 24 - RAIL) / 2, y: 0 }
    return { x: 0, y: 0 }
  }
  if (s.focus && s.panelOpen) {
    const sheet = s.sheetExpanded ? h * 0.86 : sheetHeight(h)
    return { x: 0, y: Math.min((sheet - MOBILE_TOP) / 2, h * 0.3) }
  }
  if (s.tour.active) return { x: 0, y: 70 }
  return { x: 0, y: (MOBILE_BOTTOM - MOBILE_TOP) / 2 }
}
