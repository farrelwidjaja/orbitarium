import { BODIES, BODY_MAP } from './bodies'
import { MOONS, type MoonInfo } from './moons'
import { SMALL_BODIES, type SmallBody } from './small'
import type { Body, BodyId, Target } from './types'

const fmt = (n: number, digits = 0) => n.toLocaleString('id-ID', { maximumFractionDigits: digits })

function periodText(days: number) {
  if (days < 1) {
    const h = days * 24
    const hh = Math.floor(h)
    const mm = Math.round((h - hh) * 60)
    return `${hh} jam ${mm} menit`
  }
  return `${fmt(days, days < 10 ? 2 : 1)} hari`
}

function bodyTarget(b: Body): Target {
  return {
    id: b.id,
    name: b.name,
    nickname: b.nickname,
    kind: b.kind,
    order: b.order,
    color: b.color,
    group: b.id === 'matahari' ? 'bintang' : b.bodyClass === 'katai' ? 'katai' : 'planet',
    radiusKm: b.radiusKm,
    description: b.description,
    stats: b.stats,
    history: b.history,
    facts: b.facts,
    missions: b.missions,
    why: b.why,
    analogies: b.analogies,
    keywords: [b.kind],
  }
}

function moonTarget(m: MoonInfo): Target {
  const p = BODY_MAP[m.parent]
  const ratio = m.radiusKm / 6371
  return {
    id: m.id,
    name: m.name,
    nickname: `Satelit ${p.name}`,
    kind: 'Satelit alami',
    order: `Mengorbit ${p.name}`,
    color: m.color,
    group: 'satelit',
    parent: m.parent,
    radiusKm: m.radiusKm,
    description: m.description,
    stats: [
      { label: 'Diameter', value: `${fmt(m.radiusKm * 2)} km`, note: ratio >= 0.1 ? `≈${fmt(ratio, 2)} kali Bumi` : undefined },
      { label: `Jarak dari ${p.name}`, value: `${fmt(m.distanceKm)} km`, note: 'dari pusat planet' },
      { label: 'Satu kali orbit', value: periodText(m.periodDays), note: m.retrograde ? 'berlawanan arah putaran planet' : undefined },
      { label: 'Ditemukan', value: m.discovered },
      { label: 'Tersusun dari', value: m.composition },
    ],
    history: [],
    facts: m.facts,
    missions: m.missions,
    why: m.why,
    keywords: [p.name, 'bulan', 'satelit'],
  }
}

function smallTarget(s: SmallBody): Target {
  return {
    id: s.id,
    name: s.name,
    nickname: s.nickname,
    kind: s.kind,
    order: s.type === 'komet' ? 'Komet' : 'Sabuk asteroid dan sekitarnya',
    color: s.color,
    group: s.type,
    radiusKm: s.radiusKm,
    description: s.description,
    stats: s.stats,
    history: s.history,
    facts: s.facts,
    missions: s.missions,
    why: s.why,
    keywords: [s.nickname, s.type],
  }
}

export const TARGETS: Target[] = [...BODIES.map(bodyTarget), ...MOONS.map(moonTarget), ...SMALL_BODIES.map(smallTarget)]
export const TARGET_MAP = Object.fromEntries(TARGETS.map((t) => [t.id, t])) as Record<string, Target>

export function isBody(id: string | null | undefined): id is BodyId {
  return Boolean(id && id in BODY_MAP)
}

/** Planet yang menjadi "rumah" sebuah target, untuk navigasi dan label. */
export function homeBody(id: string): BodyId | null {
  if (isBody(id)) return id
  return TARGET_MAP[id]?.parent ?? null
}

export function moonsOf(id: BodyId) {
  return MOONS.filter((m) => m.parent === id)
}

/* ------------------------------------------------------------------ */
/* Ukuran dan jarak tampilan satelit (skala visual).                    */
/* ------------------------------------------------------------------ */
export interface MoonDisplay {
  /** Jari-jari relatif jari-jari planet induk. */
  size: number
  /** Jarak orbit relatif jari-jari planet induk. */
  orbit: number
}

/**
 * Ukuran satelit dipadatkan (akar pangkat) supaya satelit kecil tetap terlihat,
 * tetapi urutan besar-kecilnya tetap benar. Bulan Bumi memakai rasio aslinya.
 * Jarak memakai skala logaritma supaya satelit dekat dan jauh muat di layar.
 */
export const MOON_DISPLAY: Record<string, MoonDisplay> = (() => {
  const out: Record<string, MoonDisplay> = {}
  for (const b of BODIES) {
    const list = MOONS.filter((m) => m.parent === b.id).sort((x, y) => x.distanceKm - y.distanceKm)
    let prev = b.rings ? b.rings.outer + 0.15 : 1.25
    for (const m of list) {
      const ratio = m.radiusKm / b.radiusKm
      const size = Math.min(0.42, Math.max(0.035, 0.27 * Math.pow(ratio / 0.273, 0.55)))
      let orbit = 1.6 + 0.75 * Math.log(m.distanceKm / b.radiusKm)
      orbit = Math.max(orbit, prev + size + 0.22)
      out[m.id] = { size, orbit }
      prev = orbit + size
    }
  }
  return out
})()
