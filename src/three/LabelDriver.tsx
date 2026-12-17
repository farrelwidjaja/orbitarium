import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { BODIES } from '../data/bodies'
import type { BodyId } from '../data/types'
import { SIM, systemExtent } from '../state/sim'
import { useApp } from '../state/store'

/** Elemen DOM label, didaftarkan oleh komponen Labels di lapisan UI. */
export const LABEL_ELS = new Map<string, HTMLElement>()

interface Item {
  key: string
  pos: THREE.Vector3
  radius: number
  priority: number
  parent?: BodyId
}

const _v = new THREE.Vector3()
const _c = new THREE.Vector3()
const rects: { x: number; y: number; w: number; h: number }[] = []

/**
 * Memproyeksikan posisi benda ke layar dan menggeser label tiap frame tanpa
 * render ulang React. Label yang bertabrakan disembunyikan menurut prioritas,
 * dan label kecil (Pluto, bulan) disembunyikan saat kamera sangat jauh.
 */
export function LabelDriver() {
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)

  useFrame(() => {
    const s = useApp.getState()
    const show = s.showLabels && !s.uiHidden && s.introDone
    const camDist = camera.position.length()
    const far = camDist > systemExtent(SIM.mix) * 2.4
    const items: Item[] = []
    for (const b of BODIES) {
      let pr = b.id === 'matahari' ? 8 : b.bodyClass === 'gas' ? 6 : b.bodyClass === 'katai' ? 2 : 5
      if (s.focus === b.id) pr = 20
      if (s.hover === b.id) pr = 30
      items.push({ key: b.id, pos: SIM.positions[b.id], radius: SIM.radii[b.id], priority: pr })
      b.moons?.forEach((m) => {
        const p = SIM.moonPositions[m.id]
        if (p) items.push({ key: m.id, pos: p, radius: SIM.radii[b.id] * m.size, priority: 1, parent: b.id })
      })
    }
    items.sort((a, b) => b.priority - a.priority)
    rects.length = 0

    const tanHalf = Math.tan(THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov / 2))
    for (const it of items) {
      const el = LABEL_ELS.get(it.key)
      if (!el) continue
      let visible = show
      if (visible && it.parent) {
        // Label bulan hanya muncul saat planet induknya sedang difokuskan dan cukup dekat.
        const parentDist = camera.position.distanceTo(SIM.positions[it.parent])
        visible = s.focus === it.parent && parentDist < SIM.radii[it.parent] * 16
      }
      if (visible && far && (it.key === 'pluto' || it.parent) && s.focus !== it.key) visible = false
      if (visible) {
        _c.copy(it.pos).applyMatrix4(camera.matrixWorldInverse)
        if (_c.z > -0.01) visible = false
      }
      let x = 0
      let y = 0
      if (visible) {
        _v.copy(it.pos).project(camera)
        x = (_v.x * 0.5 + 0.5) * size.width
        y = (-_v.y * 0.5 + 0.5) * size.height
        const pxRadius = (it.radius / (-_c.z * tanHalf)) * (size.height / 2)
        y += Math.min(pxRadius, size.height * 0.3) + 10
        if (x < -40 || x > size.width + 40 || y < -20 || y > size.height + 20) visible = false
      }
      if (visible) {
        const w = el.offsetWidth || 80
        const h = el.offsetHeight || 22
        const r = { x: x - w / 2, y, w, h }
        const hitOther = rects.some((o) => r.x < o.x + o.w + 4 && r.x + r.w + 4 > o.x && r.y < o.y + o.h && r.y + r.h > o.y)
        if (hitOther && it.priority < 20) visible = false
        else rects.push(r)
      }
      el.style.opacity = visible ? '1' : '0'
      el.style.visibility = visible ? 'visible' : 'hidden'
      if (visible) el.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0) translateX(-50%)`
      const active = it.key === s.hover || it.key === s.focus
      el.classList.toggle('is-active', active)
    }
  })
  return null
}
