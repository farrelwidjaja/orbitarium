import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { BODIES } from '../data/bodies'
import { MOONS } from '../data/moons'
import { SMALL_BODIES } from '../data/small'
import { SIM, systemExtent } from '../state/sim'
import { useApp } from '../state/store'
import { moonVisible, smallVisible } from './Minor'

/** Elemen DOM label, didaftarkan oleh komponen Labels di lapisan UI. */
export const LABEL_ELS = new Map<string, HTMLElement>()

interface Item {
  key: string
  priority: number
  /** Jarak kamera ke benda, dipakai untuk uji ketertutupan. */
  dist: number
  x: number
  y: number
  /** Jari-jari benda dalam piksel layar. */
  px: number
  visible: boolean
}

const _v = new THREE.Vector3()
const _c = new THREE.Vector3()
const _cam = new THREE.Vector3()
const _dir = new THREE.Vector3()
const _oc = new THREE.Vector3()
const rects: { x: number; y: number; w: number; h: number }[] = []
const items: Item[] = []
const occluders: { id: string; parent?: string }[] = []

/**
 * Apakah garis dari kamera ke titik target terhalang bola benda lain.
 * Ini yang mencegah label "Europa" tampil di atas Jupiter saat Europa ada di
 * belakangnya, atau label Pluto tampil menembus Merkurius.
 */
function occluded(target: THREE.Vector3, selfId: string, selfParent: string | undefined) {
  _dir.copy(target).sub(_cam)
  const len = _dir.length()
  if (len < 1e-6) return false
  _dir.divideScalar(len)
  for (const o of occluders) {
    if (o.id === selfId) continue
    const c = SIM.positions[o.id]
    const r = SIM.radii[o.id]
    if (!c || !r) continue
    _oc.copy(c).sub(_cam)
    const t = _oc.dot(_dir)
    // Penghalang harus ada di antara kamera dan target, bukan di belakang target.
    if (t <= 0 || t >= len - r * 0.5) continue
    // Satelit yang berada di depan planet induknya tidak dianggap tertutup oleh planet itu.
    if (o.id === selfParent && t > len) continue
    const d2 = _oc.lengthSq() - t * t
    if (d2 < r * r * 0.98) return true
  }
  return false
}

/**
 * Memproyeksikan posisi benda ke layar dan menggeser label tiap frame tanpa
 * render ulang React. Label disembunyikan kalau bendanya tertutup benda lain,
 * kalau tabrakan dengan label yang lebih penting, atau kalau terlalu kecil.
 */
export function LabelDriver() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const size = useThree((s) => s.size)

  useFrame(() => {
    // Kamera baru saja digeser oleh CameraRig pada frame ini. Tanpa baris ini,
    // label memakai posisi kamera frame sebelumnya dan tampak tertinggal dari bendanya.
    camera.updateMatrixWorld()
    camera.getWorldPosition(_cam)
    const s = useApp.getState()
    const show = s.showLabels && !s.uiHidden && s.introDone
    const camDist = _cam.length()
    const far = camDist > systemExtent(SIM.mix) * 2.4
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    const halfH = size.height / 2

    // Daftar benda yang bisa menutupi label: Matahari, planet, dan satelit yang sedang tampil.
    occluders.length = 0
    for (const b of BODIES) occluders.push({ id: b.id })
    for (const m of MOONS) if (moonVisible(m, _cam)) occluders.push({ id: m.id, parent: m.parent })

    items.length = 0
    const add = (key: string, priority: number, visible: boolean, parent?: string) => {
      const pos = SIM.positions[key]
      const radius = SIM.radii[key] ?? 0.1
      let x = 0
      let y = 0
      let px = 0
      let dist = 0
      if (visible && pos) {
        _c.copy(pos).applyMatrix4(camera.matrixWorldInverse)
        if (_c.z > -0.01) visible = false
        else {
          dist = -_c.z
          _v.copy(pos).project(camera)
          x = (_v.x * 0.5 + 0.5) * size.width
          y = (-_v.y * 0.5 + 0.5) * size.height
          px = (radius / (dist * tanHalf)) * halfH
          if (s.focus !== key && occluded(pos, key, parent)) visible = false
        }
      }
      if (s.focus === key) priority = 20
      if (s.hover === key) priority = 30
      items.push({ key, priority, dist, x, y, px, visible })
    }

    for (const b of BODIES) {
      const pr = b.id === 'matahari' ? 8 : b.bodyClass === 'gas' ? 7 : b.bodyClass === 'katai' ? 3 : 6
      let vis = show
      if (vis && far && b.id === 'pluto' && s.focus !== 'pluto') vis = false
      add(b.id, pr, vis)
    }
    for (const m of MOONS) {
      let vis = show && moonVisible(m, _cam)
      if (vis && s.focus !== m.id) {
        // Label satelit hanya muncul saat kamera cukup dekat dengan planet induknya.
        const pr = SIM.radii[m.parent]
        const near = _cam.distanceTo(SIM.positions[m.parent]) < pr * (s.focus === m.parent ? 30 : 16)
        vis = near
      }
      add(m.id, 2, vis, m.parent)
    }
    for (const b of SMALL_BODIES) {
      let vis = show && smallVisible(b)
      if (vis && far && s.focus !== b.id) vis = false
      add(b.id, b.type === 'komet' ? 4 : 2.5, vis)
    }

    // Label untuk benda yang tampak sangat kecil di layar disembunyikan,
    // kecuali sedang dipilih, supaya layar tidak penuh tulisan.
    for (const it of items) {
      if (!it.visible || it.priority >= 20) continue
      const isMoon = SIM.moonAngles[it.key] !== undefined
      if (isMoon && it.px < 1.1) it.visible = false
    }

    items.sort((a, b) => b.priority - a.priority || a.dist - b.dist)
    rects.length = 0

    for (const it of items) {
      const el = LABEL_ELS.get(it.key)
      if (!el) continue
      let visible = it.visible
      let lx = it.x
      let ly = it.y + Math.min(it.px, size.height * 0.3) + 10
      if (visible && (lx < -40 || lx > size.width + 40 || ly < -20 || ly > size.height + 20)) visible = false
      if (visible && it.priority < 20) {
        // Label tidak boleh duduk di atas piringan benda lain yang lebih dekat ke kamera.
        for (const o of items) {
          if (o === it || !o.visible || o.dist >= it.dist || o.px < 6) continue
          const dx = lx - o.x
          const dy = ly + 8 - o.y
          if (dx * dx + dy * dy < o.px * o.px) {
            visible = false
            break
          }
        }
      }
      if (visible) {
        const w = el.offsetWidth || 80
        const h = el.offsetHeight || 22
        let r = { x: lx - w / 2, y: ly, w, h }
        const hits = (q: typeof r) => rects.some((o) => q.x < o.x + o.w + 4 && q.x + q.w + 4 > o.x && q.y < o.y + o.h + 2 && q.y + q.h + 2 > o.y)
        if (hits(r)) {
          // Coba taruh label di atas benda sebelum menyerah.
          const up = { ...r, y: it.y - Math.min(it.px, size.height * 0.3) - 10 - h }
          if (!hits(up)) {
            r = up
            ly = up.y
          } else if (it.priority < 20) visible = false
        }
        if (visible) rects.push(r)
        lx = r.x + w / 2
      }
      el.style.opacity = visible ? '1' : '0'
      el.style.visibility = visible ? 'visible' : 'hidden'
      if (visible) el.style.transform = `translate3d(${Math.round(lx)}px, ${Math.round(ly)}px, 0) translateX(-50%)`
      el.classList.toggle('is-active', it.key === s.hover || it.key === s.focus)
    }
  })
  return null
}
