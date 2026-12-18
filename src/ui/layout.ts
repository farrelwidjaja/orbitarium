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

/**
 * Jarak dari tiap tepi layar yang tertutup UI (piksel). Label yang terpaksa
 * digeser ke tepi ditaruh di dalam batas ini supaya tidak tersembunyi di
 * bawah tombol atau panel.
 */
export function uiInsets(w: number, h: number, s: LayoutState & { sheetExpanded: boolean }) {
  type R = { x: number; y: number; w: number; h: number }
  const blocks: R[] = []
  if (s.uiHidden) return { t: 8, r: 8, b: 8, l: 8, blocks }
  if (isDesktop(w)) {
    return {
      t: 64,
      l: 232,
      r: s.focus && s.panelOpen ? panelWidth(w) + 40 : 76,
      b: s.tour.active ? 200 : 96,
      blocks,
    }
  }
  // HP: bilah atas di paling atas, deret tombol zoom (kanan) dan tombol Fakta
  // atau Info (kiri) tepat di bawahnya, chip planet dan bilah waktu di bawah.
  const landscape = h < 500 && w > h
  let b = landscape ? 122 : 150
  if (s.focus && s.panelOpen) b = (s.sheetExpanded ? h - 114 : sheetHeight(h)) + 8
  else if (s.tour.active) b = landscape ? 170 : 210
  blocks.push({ x: w - 210, y: 56, w: 210, h: 56 }, { x: 0, y: 56, w: 140, h: 56 })
  return { t: 56, r: 8, b: Math.min(b, h * 0.7), l: 8, blocks }
}
