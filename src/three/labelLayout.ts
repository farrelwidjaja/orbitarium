import * as THREE from 'three'
import { BODIES } from '../data/bodies'
import { MOONS } from '../data/moons'
import { SMALL_BODIES } from '../data/small'
import { SIM, systemExtent } from '../state/sim'
import { useApp } from '../state/store'
import { moonVisible, smallVisible } from './visibility'

/**
 * Tata letak label nama benda langit.
 *
 * Aturannya:
 * - Matahari, delapan planet, dan Pluto ("label utama") tidak pernah disembunyikan
 *   hanya karena ruang sempit. Kalau bertabrakan, label digeser ke sisi lain,
 *   menjauh dengan garis penunjuk, lalu diperkecil. Label utama hanya hilang
 *   kalau bendanya di belakang kamera, jauh di luar layar, atau tertutup benda lain.
 * - Label benda kecil (satelit, komet, asteroid) mengalah: disembunyikan kalau
 *   tidak ada tempat. Perubahan tampil/sembunyi ditahan beberapa frame
 *   (histeresis) supaya tidak berkedip.
 * - Tidak ada label yang diletakkan di atas piringan dan cahaya Matahari,
 *   atau di atas piringan benda lain yang lebih dekat ke kamera.
 * - Posisi yang sudah dipilih dipertahankan selama masih kosong, supaya label
 *   tidak melompat-lompat antar sisi.
 *
 * Modul ini tidak menyentuh DOM, jadi bisa diuji di Node.
 */

export interface LabelOut {
  key: string
  visible: boolean
  /** Sudut kiri atas label, piksel layar. */
  x: number
  y: number
  scale: number
  /** Garis penunjuk dari tepi label ke benda, bila label digeser menjauh. */
  lead: { x1: number; y1: number; x2: number; y2: number } | null
  major: boolean
  /** Label terpaksa berada di atas cahaya Matahari; latarnya dibuat lebih pekat. */
  onGlow: boolean
}

interface Item {
  key: string
  major: boolean
  priority: number
  dist: number
  x: number
  y: number
  px: number
  visible: boolean
  w: number
  h: number
  out: LabelOut
}

interface Memo {
  cand: number
  shown: boolean
  /** Jumlah frame berturut-turut keadaan yang diinginkan berbeda dari keadaan tampil. */
  pending: number
  occl: number
  /** Berapa frame posisi lama sudah tidak kosong. */
  stale: number
  scale: number
}

type Rect = { x: number; y: number; w: number; h: number }
type Disc = { x: number; y: number; r: number; key: string; dist: number }

const MEMO = new Map<string, Memo>()
const HOLD_FRAMES = 8
const OCCL_FRAMES = 3
const EDGE = 8

/** Batas area bebas UI untuk panggilan layoutLabels yang sedang berjalan. */
let IN = { t: EDGE, r: EDGE, b: EDGE, l: EDGE }
let BLOCKS: Rect[] = []

const _v = new THREE.Vector3()
const _c = new THREE.Vector3()
const _cam = new THREE.Vector3()
const _dir = new THREE.Vector3()
const _oc = new THREE.Vector3()

const occluders: { id: string; parent?: string }[] = []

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
    if (t <= 0 || t >= len - r * 0.5) continue
    if (o.id === selfParent && t > len) continue
    const d2 = _oc.lengthSq() - t * t
    if (d2 < r * r * 0.98) return true
  }
  return false
}

function overlapArea(a: Rect, b: Rect, pad: number) {
  const w = Math.min(a.x + a.w + pad, b.x + b.w) - Math.max(a.x - pad, b.x)
  const h = Math.min(a.y + a.h + pad, b.y + b.h) - Math.max(a.y - pad, b.y)
  return w > 0 && h > 0 ? w * h : 0
}

/** Seberapa dalam persegi masuk ke lingkaran (0 kalau tidak menyentuh). */
function discHit(r: Rect, d: Disc) {
  const nx = Math.max(r.x, Math.min(d.x, r.x + r.w))
  const ny = Math.max(r.y, Math.min(d.y, r.y + r.h))
  const dx = nx - d.x
  const dy = ny - d.y
  const dd = Math.sqrt(dx * dx + dy * dy)
  return dd < d.r ? d.r - dd : 0
}

/**
 * Calon posisi label relatif terhadap benda: [arah x, arah y, jauh?].
 * Urutan = urutan kesukaan.
 */
const CANDS: [number, number, boolean][] = [
  [0, 1, false], // bawah
  [0, -1, false], // atas
  [1, 0, false], // kanan
  [-1, 0, false], // kiri
  [0.8, 0.8, true], // kanan bawah, dengan garis
  [-0.8, 0.8, true],
  [0.8, -0.8, true],
  [-0.8, -0.8, true],
  [0, 1, true], // bawah jauh
  [0, -1, true],
  [1.2, 0, true],
  [-1.2, 0, true],
  [1.4, 1.4, true], // jauh sekali, diagonal
  [-1.4, 1.4, true],
  [1.4, -1.4, true],
  [-1.4, -1.4, true],
  [0, 2.2, true], // lebih jauh lagi, untuk tampilan yang padat di ponsel
  [0, -2.2, true],
  [2.2, 0.6, true],
  [-2.2, 0.6, true],
]
const MINOR_CANDS = 2
const SCALES = [1, 0.86, 0.74, 0.64]

function candRect(it: Item, c: number, scale: number, W: number, H: number) {
  const [dx, dy, far] = CANDS[c]
  const w = it.w * scale
  const h = it.h * scale
  const r = Math.min(it.px, H * 0.3)
  const gap = far ? 26 + h : 7
  let cx = it.x
  let cy = it.y
  if (dx === 0) {
    cy += dy * (r + gap + h / 2)
  } else if (dy === 0) {
    cx += dx * (r + gap * 0.6 + w / 2)
  } else {
    cx += dx * (r + gap + w / 2)
    cy += dy * (r + gap)
  }
  let x = cx - w / 2
  let y = cy - h / 2
  const free = { x, y }
  // Label utama yang tepat di tepi bingkai digeser masuk supaya tetap terbaca.
  x = Math.max(IN.l, Math.min(W - IN.r - w, x))
  y = Math.max(IN.t, Math.min(H - IN.b - h, y))
  const clamped = Math.abs(x - free.x) > 0.5 || Math.abs(y - free.y) > 0.5
  return { rect: { x, y, w, h }, far, clamped }
}

/**
 * Tempat cadangan di tepi bingkai (pojok dan tengah sisi), dipakai bila semua
 * tempat di sekitar benda tertutup piringan atau cahaya Matahari. Label diberi
 * garis penunjuk ke bendanya.
 */
const SPOTS: [number, number][] = [
  [0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0], [0.5, 1], [0, 0.5], [1, 0.5],
]
const SPOT_BASE = 1000

function spotRect(i: number, scale: number, it: Item, W: number, H: number) {
  const [fx, fy] = SPOTS[i]
  const w = it.w * scale
  const h = it.h * scale
  const x = IN.l + fx * (W - IN.l - IN.r - w)
  const y = IN.t + fy * (H - IN.t - IN.b - h)
  return { rect: { x, y, w, h }, far: true, clamped: true }
}

function rectFor(it: Item, c: number, scale: number, W: number, H: number) {
  return c >= SPOT_BASE ? spotRect(c - SPOT_BASE, scale, it, W, H) : candRect(it, c, scale, W, H)
}

function leadFor(it: Item, rect: Rect) {
  // Titik terdekat pada tepi label ke pusat benda.
  const x1 = Math.max(rect.x, Math.min(it.x, rect.x + rect.w))
  const y1 = Math.max(rect.y, Math.min(it.y, rect.y + rect.h))
  const dx = it.x - x1
  const dy = it.y - y1
  const d = Math.sqrt(dx * dx + dy * dy)
  const r = Math.min(it.px, 4000) + 3
  if (d <= r + 4) return null
  return { x1, y1, x2: it.x - (dx / d) * r, y2: it.y - (dy / d) * r }
}

export interface LayoutInput {
  camera: THREE.PerspectiveCamera
  width: number
  height: number
  /** Lebar dan tinggi label dalam piksel pada skala 1. */
  measure: (key: string) => { w: number; h: number }
  /** Jarak dari tepi layar yang tertutup UI. */
  insets?: { t: number; r: number; b: number; l: number; blocks?: Rect[] }
}

/** Hitung tata letak semua label untuk satu frame. */
export function layoutLabels({ camera, width: W, height: H, measure, insets }: LayoutInput): LabelOut[] {
  IN =
    insets && W - insets.l - insets.r >= 140 && H - insets.t - insets.b >= 60
      ? { t: Math.max(EDGE, insets.t), r: Math.max(EDGE, insets.r), b: Math.max(EDGE, insets.b), l: Math.max(EDGE, insets.l) }
      : { t: EDGE, r: EDGE, b: EDGE, l: EDGE }
  BLOCKS = insets?.blocks ?? []
  camera.updateMatrixWorld()
  camera.getWorldPosition(_cam)
  const s = useApp.getState()
  const show = s.showLabels && !s.uiHidden && s.introDone
  const camDist = _cam.length()
  const far = camDist > systemExtent(SIM.mix) * 2.4
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
  const halfH = H / 2

  occluders.length = 0
  for (const b of BODIES) occluders.push({ id: b.id })
  for (const m of MOONS) if (moonVisible(m, _cam)) occluders.push({ id: m.id, parent: m.parent })

  const items: Item[] = []
  let sunGlow: Disc | null = null
  const add = (key: string, major: boolean, priority: number, wanted: boolean, parent?: string) => {
    const pos = SIM.positions[key]
    const radius = SIM.radii[key] ?? 0.1
    const { w, h } = measure(key)
    const out: LabelOut = { key, visible: false, x: 0, y: 0, scale: 1, lead: null, major, onGlow: false }
    const it: Item = { key, major, priority, dist: 0, x: 0, y: 0, px: 0, visible: false, w, h, out }
    if (s.focus === key) it.priority = 20
    if (s.hover === key) it.priority = 30
    items.push(it)
    if (!wanted || !pos) return
    _c.copy(pos).applyMatrix4(camera.matrixWorldInverse)
    if (_c.z > -0.01) return
    it.dist = -_c.z
    _v.copy(pos).project(camera)
    it.x = (_v.x * 0.5 + 0.5) * W
    it.y = (-_v.y * 0.5 + 0.5) * H
    it.px = (radius / (it.dist * tanHalf)) * halfH
    // Cahaya Matahari tetap dihindari walau pusatnya di luar layar atau
    // tertutup planet, karena piringannya bisa tetap masuk ke bingkai.
    if (key === 'matahari') sunGlow = { x: it.x, y: it.y, r: it.px * 1.45 + 6, key, dist: it.dist }
    // Benda yang jauh di luar layar tidak diberi label. Yang hanya sedikit
    // keluar tetap berlabel, labelnya digeser masuk ke tepi.
    const mx = W * 0.12
    const my = H * 0.12
    if (it.x < -mx || it.x > W + mx || it.y < -my || it.y > H + my) return
    // Ketertutupan ditahan beberapa frame agar label tidak berkedip saat benda
    // baru menyentuh tepi benda lain.
    const memo = memoOf(key)
    const occ = s.focus !== key && occluded(pos, key, parent)
    memo.occl = occ ? Math.min(memo.occl + 1, OCCL_FRAMES) : Math.max(memo.occl - 1, 0)
    if (memo.occl >= OCCL_FRAMES || (occ && !memo.shown)) return
    it.visible = true
  }

  for (const b of BODIES) {
    const pr = b.id === 'matahari' ? 10 : b.id === 'pluto' ? 8 : 9
    add(b.id, true, pr, show)
  }
  for (const m of MOONS) {
    let vis = show && moonVisible(m, _cam)
    if (vis && s.focus !== m.id) {
      const pr = SIM.radii[m.parent]
      vis = _cam.distanceTo(SIM.positions[m.parent]) < pr * (s.focus === m.parent ? 30 : 16)
    }
    add(m.id, false, 5, vis, m.parent)
  }
  for (const b of SMALL_BODIES) {
    let vis = show && smallVisible(b)
    if (vis && far && s.focus !== b.id) vis = false
    add(b.id, false, b.type === 'komet' ? 4 : 3, vis)
  }

  // Satelit yang tampak sangat kecil di layar tidak diberi label.
  for (const it of items) {
    if (!it.visible || it.priority >= 20 || it.major) continue
    if (SIM.moonAngles[it.key] !== undefined && it.px < 1.1) it.visible = false
  }

  // Piringan yang harus dihindari label: Matahari beserta cahayanya, dan
  // benda yang tampak cukup besar.
  const discs: Disc[] = []
  for (const it of items) {
    if (!it.visible) continue
    if (it.key === 'matahari') continue
    else if (it.px >= 5) discs.push({ x: it.x, y: it.y, r: it.px + 2, key: it.key, dist: it.dist })
  }

  if (sunGlow) discs.push(sunGlow)
  const sunDisc = sunGlow

  // Label yang dipilih atau disorot dulu, lalu label utama, lalu benda kecil.
  items.sort((a, b) => b.priority - a.priority || a.dist - b.dist)
  const placed: Rect[] = []

  for (const it of items) {
    const memo = memoOf(it.key)
    const out = it.out
    if (!it.visible) {
      memo.shown = false
      memo.pending = 0
      continue
    }
    const forced = it.major || it.priority >= 20
    const nCand = forced ? CANDS.length : MINOR_CANDS

    const cost = (rect: Rect, clamped: boolean) => {
      let c = 0
      for (const p of placed) c += overlapArea(rect, p, 3)
      for (const d of discs) {
        if (d.key === it.key) continue
        // Benda di belakang label (lebih jauh dari kamera) boleh tertutup label,
        // kecuali Matahari, yang cahayanya membuat label sulit dibaca.
        if (d.key !== 'matahari' && d.dist > it.dist) continue
        const hit = discHit(rect, d)
        if (hit > 0) c += 400 + hit * 60
      }
      // Label yang masuk ke bawah tombol atau panel akan tertutup UI.
      const under =
        Math.max(0, IN.t - rect.y) + Math.max(0, rect.y + rect.h - (H - IN.b)) +
        Math.max(0, IN.l - rect.x) + Math.max(0, rect.x + rect.w - (W - IN.r))
      if (under > 0) c += 300 + under * 20
      for (const b of BLOCKS) {
        const a = overlapArea(rect, b, 0)
        if (a > 0) c += 300 + a
      }
      if (clamped) c += 0.5
      return c
    }

    type Pick = { cand: number; scale: number; rect: Rect; far: boolean; clamped: boolean; cost: number }
    let best: Pick | null = null
    // Posisi lama dipertahankan selama masih kosong, dan baru ditinggalkan kalau
    // sudah terisi beberapa frame berturut-turut. Ini mencegah label melompat
    // bolak-balik antar sisi saat planet bergerak.
    let keep: Pick | null = null
    if (memo.shown && (memo.cand < nCand || (forced && memo.cand >= SPOT_BASE))) {
      const { rect, far: isFar, clamped } = rectFor(it, memo.cand, memo.scale, W, H)
      if (!clamped || forced) {
        const k = cost(rect, clamped)
        keep = { cand: memo.cand, scale: memo.scale, rect, far: isFar, clamped, cost: k }
        if (k < 1) memo.stale = 0
        else memo.stale++
      }
    }
    if (keep && (keep.cost < 1 || (memo.stale < 6 && keep.cost < 400))) best = keep
    else {
      const scales = forced ? SCALES : [1]
      search: for (const sc of scales) {
        for (let c = 0; c < nCand; c++) {
          const { rect, far: isFar, clamped } = candRect(it, c, sc, W, H)
          if (clamped && !forced) continue
          const k = cost(rect, clamped)
          if (!best || k < best.cost) best = { cand: c, scale: sc, rect, far: isFar, clamped, cost: k }
          if (k < 1) break search
        }
      }
      // Semua tempat dekat benda tertutup Matahari: pindah ke tepi bingkai
      // yang paling jauh dari cahayanya.
      if (forced && best && best.cost >= 400) {
        for (const sc of [1, 0.86]) {
          for (let i = 0; i < SPOTS.length; i++) {
            const { rect, far: isFar, clamped } = spotRect(i, sc, it, W, H)
            const k = cost(rect, clamped) + 0.5
            if (k < best.cost) best = { cand: SPOT_BASE + i, scale: sc, rect, far: isFar, clamped, cost: k }
          }
        }
      }
      memo.stale = 0
    }

    let want = !!best
    if (!forced && best && best.cost >= 1) want = false

    // Histeresis untuk label benda kecil.
    if (!forced) {
      if (want !== memo.shown) {
        memo.pending++
        if (memo.pending >= HOLD_FRAMES) {
          memo.shown = want
          memo.pending = 0
        }
      } else memo.pending = 0
      // Saat masih "ditahan tampil" padahal tempatnya terisi, label tetap di posisi
      // lamanya tetapi tidak dicatat sebagai penghalang.
    } else {
      memo.shown = true
      memo.pending = 0
    }

    if (!memo.shown || !best) {
      out.visible = false
      continue
    }
    memo.cand = best.cand
    memo.scale = best.scale
    out.visible = true
    out.x = best.rect.x
    out.y = best.rect.y
    out.scale = best.scale
    out.lead = best.far || best.clamped ? leadFor(it, best.rect) : null
    out.onGlow = sunDisc ? discHit(best.rect, sunDisc) > 0 : false
    if (want) placed.push(best.rect)
  }

  return items.map((it) => it.out)
}

function memoOf(key: string) {
  let m = MEMO.get(key)
  if (!m) {
    m = { cand: 0, shown: false, pending: 0, occl: 0, stale: 0, scale: 1 }
    MEMO.set(key, m)
  }
  return m
}

/** Untuk uji: lupakan riwayat posisi label. */
export function resetLabelMemory() {
  MEMO.clear()
}
