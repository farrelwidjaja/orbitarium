import * as THREE from 'three'
import { BODIES } from '../data/bodies'
import type { Body, BodyId } from '../data/types'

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
  /** Posisi dunia tiap benda, diperbarui di awal tiap frame. */
  positions: Object.fromEntries(BODIES.map((b) => [b.id, new THREE.Vector3()])) as Record<BodyId, THREE.Vector3>,
  /** Jari-jari tampilan tiap benda pada frame ini. */
  radii: Object.fromEntries(BODIES.map((b) => [b.id, b.cine.radius])) as Record<BodyId, number>,
  /** Pergeseran pusat pandang (px) agar planet tidak tertutup panel. */
  viewOffset: { x: 0, y: 0 },
  /** FPS terukur, untuk kualitas otomatis dan uji. */
  fps: 60,
  /** Kemajuan singgah tur (0..1) untuk bilah progres. */
  tourProgress: 0,
  /** Posisi dunia bulan-bulan, untuk label. */
  moonPositions: {} as Record<string, THREE.Vector3>,
}

/** Hari simulasi per detik nyata pada kecepatan 1×. */
export const DAYS_PER_SECOND = 2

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

export function updateAllPositions() {
  for (const b of BODIES) {
    computePosition(b, SIM.days, SIM.mix, SIM.positions[b.id])
    SIM.radii[b.id] = displayRadius(b, SIM.mix)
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
