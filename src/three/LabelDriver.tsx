import { useFrame, useThree } from '@react-three/fiber'
import type * as THREE from 'three'
import { useApp } from '../state/store'
import { layoutLabels } from './labelLayout'
import { uiInsets } from '../ui/layout'

/** Elemen DOM label dan garis penunjuknya, didaftarkan oleh komponen Labels. */
export const LABEL_ELS = new Map<string, HTMLElement>()
export const LEAD_ELS = new Map<string, SVGLineElement>()

const sizes = new Map<string, { w: number; h: number; t: number }>()
let frame = 0

function measure(key: string) {
  const el = LABEL_ELS.get(key)
  let m = sizes.get(key)
  // Ukuran label hanya diukur ulang sesekali, supaya tidak memaksa tata letak tiap frame.
  if (!m || (m.w === 0 && el) || frame - m.t > 90) {
    m = { w: el?.offsetWidth || 70, h: el?.offsetHeight || 22, t: frame }
    sizes.set(key, m)
  }
  return m
}

/** Bagian UI yang tidak boleh ditimpa label, diukur dari DOM sesekali. */
const UI_SELECTOR =
  '.ui .topbar__actions, .ui .brand, .ui .bodylist, .ui .timebar, .ui .camctl, .ui .factcard, .ui .factpill, .ui .reopen, .ui .tourbar, .ui .panel.is-open'
let uiBlocks: { x: number; y: number; w: number; h: number }[] = []
let uiBlocksAt = -999

function readUiBlocks() {
  if (frame - uiBlocksAt < 20) return uiBlocks
  uiBlocksAt = frame
  const out: typeof uiBlocks = []
  document.querySelectorAll<HTMLElement>(UI_SELECTOR).forEach((el) => {
    const cs = getComputedStyle(el)
    if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) < 0.05) return
    const r = el.getBoundingClientRect()
    if (r.width > 0 && r.height > 0) out.push({ x: r.left - 4, y: r.top - 4, w: r.width + 8, h: r.height + 8 })
  })
  uiBlocks = out
  return out
}

/**
 * Memproyeksikan posisi benda ke layar dan menggeser label tiap frame tanpa
 * render ulang React. Aturan tata letaknya ada di labelLayout.ts.
 */
export function LabelDriver() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const size = useThree((s) => s.size)

  useFrame(() => {
    frame++
    const s = useApp.getState()
    // Batas kasar dari ukuran layar, ditambah kotak UI yang benar-benar tampil.
    const insets = { ...uiInsets(size.width, size.height, s), blocks: readUiBlocks() }
    const outs = layoutLabels({ camera, width: size.width, height: size.height, measure, insets })
    for (const o of outs) {
      const el = LABEL_ELS.get(o.key)
      const lead = LEAD_ELS.get(o.key)
      if (!el) continue
      el.style.opacity = o.visible ? '1' : '0'
      el.style.visibility = o.visible ? 'visible' : 'hidden'
      if (o.visible) {
        el.style.transform = `translate3d(${Math.round(o.x)}px, ${Math.round(o.y)}px, 0)${o.scale < 1 ? ` scale(${o.scale.toFixed(2)})` : ''}`
      }
      el.classList.toggle('is-active', o.key === s.hover || o.key === s.focus)
      el.classList.toggle('is-onglow', o.onGlow)
      if (lead) {
        if (o.visible && o.lead) {
          lead.setAttribute('x1', o.lead.x1.toFixed(1))
          lead.setAttribute('y1', o.lead.y1.toFixed(1))
          lead.setAttribute('x2', o.lead.x2.toFixed(1))
          lead.setAttribute('y2', o.lead.y2.toFixed(1))
          lead.style.opacity = '1'
        } else lead.style.opacity = '0'
      }
    }
  })
  return null
}
