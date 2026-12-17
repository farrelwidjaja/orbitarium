export type BodyId =
  | 'matahari'
  | 'merkurius'
  | 'venus'
  | 'bumi'
  | 'mars'
  | 'jupiter'
  | 'saturnus'
  | 'uranus'
  | 'neptunus'
  | 'pluto'

/** Jenis permukaan prosedural yang digambar oleh shader planet. */
export type SurfaceKind =
  | 'mercury'
  | 'venus'
  | 'earth'
  | 'mars'
  | 'jupiter'
  | 'saturn'
  | 'uranus'
  | 'neptune'
  | 'pluto'
  | 'moon'
  | 'io'
  | 'europa'
  | 'ganymede'
  | 'callisto'
  | 'titan'
  | 'rocky'
  | 'icy'
  | 'iapetus'
  | 'triton'
  | 'comet'

export type BodyClass = 'bintang' | 'batuan' | 'gas' | 'es' | 'katai'

export interface Stat {
  label: string
  value: string
  /** Keterangan kecil di bawah nilai, misalnya satuan pembanding. */
  note?: string
}

export interface Mission {
  year: string
  name: string
  text: string
}

export interface MoonDef {
  id: string
  name: string
  surface: SurfaceKind
  /** Jari-jari tampilan relatif terhadap jari-jari planet induk. */
  size: number
  /** Jarak orbit tampilan relatif terhadap jari-jari planet induk. */
  orbit: number
  /** Periode orbit sebenarnya dalam hari Bumi (dipakai untuk urutan kecepatan). */
  periodDays: number
  phase: number
}

export interface RingDef {
  /** Jari-jari dalam dan luar relatif terhadap jari-jari planet. */
  inner: number
  outer: number
  color: string
  opacity: number
  style: 'saturn' | 'uranus'
}

export interface Body {
  id: BodyId
  name: string
  nickname: string
  bodyClass: BodyClass
  /** Label jenis, misalnya "Planet batuan". */
  kind: string
  /** Urutan dari Matahari, misalnya "Planet ke-3 dari Matahari". */
  order: string
  /** Warna penanda UI (titik di daftar, lingkaran di perbandingan). */
  color: string
  surface: SurfaceKind | 'sun'

  // Data fisik nyata (dipakai simulasi dan perbandingan)
  radiusKm: number
  /** Setengah sumbu panjang orbit dalam SA. 0 untuk Matahari. */
  distanceAU: number
  /** Periode orbit dalam hari Bumi. */
  periodDays: number
  /** Bujur rata-rata pada J2000 (derajat), agar posisi mendekati kenyataan. */
  meanLongitudeJ2000: number
  /** Periode rotasi sideris dalam jam; negatif berarti berputar terbalik. */
  rotationHours: number
  tiltDeg: number
  /** Kemiringan bidang orbit terhadap ekliptika (derajat). */
  inclinationDeg: number

  // Skala sinematik
  cine: { radius: number; orbit: number }

  atmosphere?: { color: string; strength: number }
  clouds?: boolean
  rings?: RingDef
  moons?: MoonDef[]

  // Konten panel
  description: string[]
  stats: Stat[]
  history: string[]
  facts: string[]
  missions: Mission[]
  /** Satu fakta singkat untuk Tur Sinematik. */
  tourFact: string
  /** Kenapa benda ini penting dipelajari. */
  why?: string[]
  /** Perumpamaan sehari-hari. */
  analogies?: string[]
  /** Data ringkas untuk tabel perbandingan. */
  compare: {
    diameter: string
    distance: string
    day: string
    year: string
    temperature: string
    moons: string
    gravity: string
  }
}

/** Kelompok benda untuk daftar, pencarian, dan panel. */
export type TargetGroup = 'bintang' | 'planet' | 'katai' | 'satelit' | 'komet' | 'asteroid'

/**
 * Benda apa pun yang bisa dipilih: planet, satelit, komet, atau asteroid.
 * Planet memakai data Body, yang lain dibentuk dari data masing-masing.
 */
export interface Target {
  id: string
  name: string
  nickname: string
  kind: string
  order: string
  color: string
  group: TargetGroup
  /** Planet induk untuk satelit. */
  parent?: BodyId
  radiusKm: number
  description: string[]
  stats: Stat[]
  history: string[]
  facts: string[]
  missions: Mission[]
  why?: string[]
  analogies?: string[]
  /** Kata tambahan untuk pencarian. */
  keywords?: string[]
}
