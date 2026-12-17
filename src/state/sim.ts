import * as THREE from 'three'
import { BODIES, BODY_MAP } from '../data/bodies'
import { MOONS } from '../data/moons'
import { SMALL_BODIES, type SmallBody } from '../data/small'
import { MOON_DISPLAY, TARGETS } from '../data/targets'
import type { Body } from '../data/types'

/**
 * Keadaan simulasi yang berubah tiap frame. Sengaja disimpan di luar React
 * supaya tidak memicu render ulang 60 kali per detik.
 */
export const SIM = {
  /** Hari simulasi sejak tanggal awal. */
  days: 0,
  /** Tanggal awal simulasi (hari ini saat halaman dibuka). */
  startDate: new Date(),
  /** Campuran skala: 0 = Sinematik, 1 = Lebih Realistis. Dianimasikan halus. */
  mix: 0,
  /** Posisi dunia tiap benda (planet, satelit, komet, asteroid), diperbarui di awal tiap frame. */
  positions: Object.fromEntries(TARGETS.map((t) => [t.id, new THREE.Vector3()])) as Record<string, THREE.Vector3>,
  /** Jari-jari tampilan tiap benda pada frame ini. */
  radii: Object.fromEntries(TARGETS.map((t) => [t.id, 1])) as Record<string, number>,
  /** Sudut orbit tampilan tiap satelit (radian). */
  moonAngles: Object.fromEntries(MOONS.map((m, i) => [m.id, i * 2.39])) as Record<string, number>,
  /** Arah gerak komet (satuan), untuk ekor debu yang melengkung. */
  velocities: Object.fromEntries(SMALL_BODIES.map((b) => [b.id, new THREE.Vector3(1, 0, 0)])) as Record<string, THREE.Vector3>,
  /** Jarak nyata komet/asteroid dari Matahari (SA). */
  sunDistanceAU: Object.fromEntries(SMALL_BODIES.map((b) => [b.id, 1])) as Record<string, number>,
  /** Waktu animasi bersama untuk shader (detik, ikut kecepatan dan arah waktu). */
  shaderTime: { value: 0 },
  /** Pergeseran pusat pandang (px) agar planet tidak tertutup panel. */
  viewOffset: { x: 0, y: 0 },
  /** FPS terukur, untuk kualitas otomatis dan uji. */
  fps: 60,
  /** Kemajuan singgah tur (0..1) untuk bilah progres. */
  tourProgress: 0,
}

/** Hari simulasi per detik nyata pada kecepatan 1×. */
export const DAYS_PER_SECOND = 1

/** Skala "Lebih Realistis": 1 SA = 40 satuan, ukuran planet sebanding satu sama lain. */
export const REAL_AU = 40
const REAL_EARTH_RADIUS = 0.28
const REAL_SUN_RADIUS = 4

export function realRadius(b: Body) {
  if (b.id === 'matahari') return REAL_SUN_RADIUS
  return (b.radiusKm / 6371) * REAL_EARTH_RADIUS
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t

export function displayRadius(b: Body, mix: number) {
  return lerp(b.cine.radius, realRadius(b), mix)
}

export function orbitRadius(b: Body, mix: number) {
  return lerp(b.cine.orbit, b.distanceAU * REAL_AU, mix)
}

/** Ukuran keseluruhan tata surya tampilan (orbit Neptunus) untuk kamera. */
export function systemExtent(mix: number) {
  return lerp(124, 30.07 * REAL_AU, mix)
}

/** Jangkauan yang harus muat di tampilan awal: sampai orbit Pluto. */
export function overviewExtent(mix: number) {
  return lerp(144, 39.48 * REAL_AU, mix)
}

/** Sabuk asteroid: batas dalam dan luar orbit. */
export function beltRange(mix: number) {
  return { inner: lerp(42, 2.1 * REAL_AU, mix), outer: lerp(52, 3.3 * REAL_AU, mix) }
}

const DAYS_FROM_J2000_TO_START = (SIM.startDate.getTime() - Date.UTC(2000, 0, 1, 12)) / 86400000

/** Sudut orbit (radian) pada hari simulasi tertentu, dari bujur rata-rata J2000. */
export function orbitAngle(b: Body, days: number) {
  if (!b.periodDays) return 0
  const d = DAYS_FROM_J2000_TO_START + days
  const deg = b.meanLongitudeJ2000 + (360 / b.periodDays) * d
  return THREE.MathUtils.degToRad(deg)
}

const _incAxis = new THREE.Vector3()
/** Hitung posisi benda dan tulis ke `out`. Bidang orbit = bidang XZ (ekliptika). */
export function computePosition(b: Body, days: number, mix: number, out: THREE.Vector3) {
  if (b.id === 'matahari') return out.set(0, 0, 0)
  const a = orbitAngle(b, days)
  const r = orbitRadius(b, mix)
  // Arah berlawanan jarum jam dilihat dari atas (sumbu +Y).
  out.set(Math.cos(a) * r, 0, -Math.sin(a) * r)
  const inc = THREE.MathUtils.degToRad(b.inclinationDeg)
  if (inc) {
    _incAxis.set(1, 0, 0)
    out.applyAxisAngle(_incAxis, inc)
  }
  return out
}

/* ------------------------------------------------------------------ */
/* Komet dan asteroid: orbit elips Kepler.                              */
/* ------------------------------------------------------------------ */
/** Pasangan (SA, jarak tampilan sinematik) dari orbit planet, untuk memetakan jarak lain. */
const CINE_STOPS: [number, number][] = [
  [0, 7.6],
  ...BODIES.filter((b) => b.distanceAU > 0).map((b) => [b.distanceAU, b.cine.orbit] as [number, number]),
]

/** Jarak tampilan sinematik untuk jarak nyata (SA), mengikuti pemadatan orbit planet. */
export function cineDistance(au: number) {
  for (let i = 1; i < CINE_STOPS.length; i++) {
    const [a1, c1] = CINE_STOPS[i]
    if (au <= a1) {
      const [a0, c0] = CINE_STOPS[i - 1]
      return c0 + ((au - a0) / (a1 - a0)) * (c1 - c0)
    }
  }
  const [a0, c0] = CINE_STOPS[CINE_STOPS.length - 2]
  const [a1, c1] = CINE_STOPS[CINE_STOPS.length - 1]
  return c1 + ((au - a1) / (a1 - a0)) * (c1 - c0)
}

const DEG = Math.PI / 180
const SMALL_EPOCH = Object.fromEntries(SMALL_BODIES.map((b) => [b.id, Date.parse(b.perihelion + 'T00:00:00Z')])) as Record<string, number>

export function smallPeriodDays(b: SmallBody) {
  return 365.25 * Math.pow(b.a, 1.5)
}

/** Posisi nyata (SA) pada tanggal (ms UTC), dalam koordinat adegan (Y ke atas). */
export function keplerPosition(b: SmallBody, timeMs: number, out: THREE.Vector3) {
  const P = smallPeriodDays(b)
  const days = (timeMs - SMALL_EPOCH[b.id]) / 86400000
  const M = ((2 * Math.PI * days) / P) % (2 * Math.PI)
  return positionFromMeanAnomaly(b, M, out)
}

export function positionFromMeanAnomaly(b: SmallBody, M: number, out: THREE.Vector3) {
  const e = b.e
  let E = e > 0.8 ? Math.PI : M
  for (let k = 0; k < 30; k++) {
    const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E))
    E -= d
    if (Math.abs(d) < 1e-9) break
  }
  const xv = b.a * (Math.cos(E) - e)
  const yv = b.a * Math.sqrt(1 - e * e) * Math.sin(E)
  const v = Math.atan2(yv, xv)
  const r = Math.hypot(xv, yv)
  const O = b.node * DEG
  const w = b.peri * DEG
  const inc = b.i * DEG
  const u = w + v
  const x = r * (Math.cos(O) * Math.cos(u) - Math.sin(O) * Math.sin(u) * Math.cos(inc))
  const y = r * (Math.sin(O) * Math.cos(u) + Math.cos(O) * Math.sin(u) * Math.cos(inc))
  const z = r * Math.sin(u) * Math.sin(inc)
  // Ekliptika (x, y, z) ke adegan: bidang orbit = XZ, utara ekliptika = +Y.
  return out.set(x, z, -y)
}

/** Ubah posisi nyata (SA) menjadi posisi tampilan menurut campuran skala. */
export function displayFromAU(au: THREE.Vector3, mix: number, out: THREE.Vector3) {
  const r = au.length()
  if (r < 1e-9) return out.set(0, 0, 0)
  const d = lerp(cineDistance(r), r * REAL_AU, mix)
  return out.copy(au).multiplyScalar(d / r)
}

export function smallRadius(b: SmallBody, mix: number) {
  return lerp(b.cineRadius, Math.max((b.radiusKm / 6371) * REAL_EARTH_RADIUS, 0.012), mix)
}

const _au = new THREE.Vector3()
const _au2 = new THREE.Vector3()
const _local = new THREE.Vector3()
const _axisZ = new THREE.Vector3(0, 0, 1)

export function updateAllPositions() {
  for (const b of BODIES) {
    computePosition(b, SIM.days, SIM.mix, SIM.positions[b.id])
    SIM.radii[b.id] = displayRadius(b, SIM.mix)
  }
  // Satelit: di bidang khatulistiwa planet induk (Bulan kira-kira di bidang ekliptika).
  for (const m of MOONS) {
    const p = BODY_MAP[m.parent]
    const d = MOON_DISPLAY[m.id]
    const pr = SIM.radii[p.id]
    const a = SIM.moonAngles[m.id]
    _local.set(Math.cos(a) * d.orbit * pr, 0, -Math.sin(a) * d.orbit * pr)
    const tilt = p.id === 'bumi' ? 5.1 * DEG : -p.tiltDeg * DEG
    _local.applyAxisAngle(_axisZ, tilt)
    SIM.positions[m.id].copy(SIM.positions[p.id]).add(_local)
    SIM.radii[m.id] = pr * d.size
  }
  const now = SIM.startDate.getTime() + SIM.days * 86400000
  for (const b of SMALL_BODIES) {
    keplerPosition(b, now, _au)
    SIM.sunDistanceAU[b.id] = _au.length()
    displayFromAU(_au, SIM.mix, SIM.positions[b.id])
    keplerPosition(b, now + 86400000, _au2)
    SIM.velocities[b.id].copy(_au2).sub(_au).normalize()
    SIM.radii[b.id] = smallRadius(b, SIM.mix)
  }
}

export function simDate() {
  return new Date(SIM.startDate.getTime() + SIM.days * 86400000)
}

/**
 * Laju rotasi visual (radian per detik pada 1×). Rotasi asli terlalu cepat
 * untuk dilihat, jadi dipadatkan tetapi urutannya tetap: Jupiter paling cepat,
 * Venus paling lambat, dan arah putaran terbalik tetap terbalik.
 */
export function visualSpinRate(rotationHours: number) {
  const days = Math.abs(rotationHours) / 24
  const rate = 0.32 * Math.pow(1 / days, 0.4)
  return Math.sign(rotationHours) * Math.min(rate, 0.7)
}

/** Laju orbit visual bulan (radian per detik pada 1×), urutan tetap sesuai periode asli. */
export function visualMoonRate(periodDays: number) {
  return 0.9 * Math.pow(1 / periodDays, 0.5)
}

/** Pengali rotasi/bulan terhadap kecepatan waktu agar tidak berkedip di 100×. */
export function spinTimeFactor(timeScale: number) {
  if (timeScale <= 0) return 0
  return Math.max(0.15, Math.min(3, 1 + Math.log10(timeScale) * 0.9))
}
