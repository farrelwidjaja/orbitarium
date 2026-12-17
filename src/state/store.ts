import { create } from 'zustand'
import { NAV_ORDER, TOUR_ORDER } from '../data/bodies'
import { homeBody, isBody } from '../data/targets'
import { SIM } from './sim'

export type Quality = 'otomatis' | 'rendah' | 'sedang' | 'tinggi' | 'ultra'
export type ResolvedQuality = 'rendah' | 'sedang' | 'tinggi' | 'ultra'
export type ScaleMode = 'sinematik' | 'realistis'
export type Modal = null | 'pengaturan' | 'bantuan' | 'bandingkan' | 'cari'

/** Kecepatan waktu. 1× = 1 hari simulasi per detik nyata. */
export const SPEEDS = [
  { value: 0.1, label: '0,1×', name: 'Lambat', explain: '1 detik = ±2,4 jam' },
  { value: 1, label: '1×', name: 'Normal', explain: '1 detik = 1 hari' },
  { value: 10, label: '10×', name: 'Cepat', explain: '1 detik = 10 hari' },
  { value: 100, label: '100×', name: 'Sangat cepat', explain: '1 detik = 100 hari' },
  { value: 1000, label: 'Kilat', name: 'Kilat', explain: '1 detik = ±2,7 tahun' },
] as const

interface TourState {
  active: boolean
  paused: boolean
  index: number
  /** 'terbang' saat kamera berpindah, 'singgah' saat berhenti di planet. */
  phase: 'terbang' | 'singgah'
}

interface AppState {
  ready: boolean
  introDone: boolean
  focus: string | null
  hover: string | null
  /** Bertambah setiap ada permintaan terbang, agar kamera tahu ada perintah baru. */
  flightSeq: number
  flightTarget: string
  /** Panel info terbuka (bisa ditutup sambil tetap mengikuti planet). */
  panelOpen: boolean
  sheetExpanded: boolean

  paused: boolean
  timeScale: number
  /** 1 = maju, -1 = mundur. */
  timeDir: 1 | -1

  showLabels: boolean
  showOrbits: boolean
  showBelt: boolean
  showMoons: boolean
  showComets: boolean
  showMeteors: boolean
  soundOn: boolean
  volume: number
  /** Pemberitahuan halus saat kualitas otomatis berubah. */
  qualityNotice: { text: string; seq: number } | null
  safeShaders: boolean
  scaleMode: ScaleMode
  quality: Quality
  autoQuality: ResolvedQuality
  uiHidden: boolean
  isFullscreen: boolean
  reducedMotion: boolean

  modal: Modal
  compare: [string, string]
  tour: TourState

  setReady: () => void
  finishIntro: () => void
  focusOn: (id: string, opts?: { fromTour?: boolean }) => void
  overview: () => void
  step: (dir: 1 | -1) => void
  setHover: (id: string | null) => void
  closePanel: () => void
  setSheetExpanded: (v: boolean) => void
  togglePause: () => void
  setTimeScale: (v: number) => void
  resetDate: () => void
  setTimeDir: (d: 1 | -1) => void
  setDate: (d: Date) => void
  toggle: (key: 'showLabels' | 'showOrbits' | 'showBelt' | 'showMoons' | 'showComets' | 'showMeteors' | 'soundOn' | 'uiHidden') => void
  setVolume: (v: number) => void
  setScaleMode: (m: ScaleMode) => void
  setQuality: (q: Quality) => void
  setAutoQuality: (q: ResolvedQuality, notice?: boolean) => void
  setFullscreen: (v: boolean) => void
  setReducedMotion: (v: boolean) => void
  openModal: (m: Modal) => void
  setCompare: (slot: 0 | 1, id: string) => void
  startTour: () => void
  pauseTour: () => void
  resumeTour: () => void
  tourStep: (dir: 1 | -1) => void
  stopTour: () => void
  setTourPhase: (p: TourState['phase']) => void
}

export const QUALITY_LABEL: Record<ResolvedQuality, string> = { rendah: 'Rendah', sedang: 'Sedang', tinggi: 'Tinggi', ultra: 'Ultra' }

export const useApp = create<AppState>((set, get) => ({
  ready: false,
  introDone: false,
  focus: null,
  hover: null,
  flightSeq: 0,
  flightTarget: 'ikhtisar',
  panelOpen: false,
  sheetExpanded: false,

  paused: false,
  timeScale: 1,
  timeDir: 1,

  showLabels: true,
  showOrbits: true,
  showBelt: true,
  showMoons: true,
  showComets: true,
  showMeteors: false,
  soundOn: false,
  volume: 0.5,
  qualityNotice: null,
  safeShaders: false,
  scaleMode: 'sinematik',
  quality: 'otomatis',
  autoQuality: 'tinggi',
  uiHidden: false,
  isFullscreen: false,
  reducedMotion: false,

  modal: null,
  compare: ['bumi', 'jupiter'],
  tour: { active: false, paused: false, index: 0, phase: 'terbang' },

  setReady: () => set({ ready: true }),
  finishIntro: () => set({ introDone: true }),

  focusOn: (id, opts) => {
    const s = get()
    let tour = s.tour
    if (tour.active && !opts?.fromTour) {
      const i = isBody(id) ? TOUR_ORDER.indexOf(id) : -1
      // Memilih planet saat tur berjalan: lompat ke planet itu di tur,
      // atau hentikan tur kalau planet itu bukan bagian tur.
      tour = i >= 0 ? { ...tour, index: i, phase: 'terbang' } : { ...tour, active: false, paused: false }
    }
    set({
      focus: id,
      flightTarget: id,
      flightSeq: s.flightSeq + 1,
      panelOpen: !tour.active,
      sheetExpanded: false,
      tour,
      modal: s.modal === 'cari' ? null : s.modal,
    })
  },

  overview: () => {
    const s = get()
    set({
      focus: null,
      hover: null,
      flightTarget: 'ikhtisar',
      flightSeq: s.flightSeq + 1,
      panelOpen: false,
      sheetExpanded: false,
      tour: { ...s.tour, active: false, paused: false },
    })
  },

  step: (dir) => {
    const s = get()
    if (s.tour.active) return get().tourStep(dir)
    const home = s.focus ? homeBody(s.focus) : null
    const cur = home ? NAV_ORDER.indexOf(home) : 0
    const next = NAV_ORDER[(cur + dir + NAV_ORDER.length) % NAV_ORDER.length]
    get().focusOn(next)
  },

  setHover: (id) => {
    if (get().hover !== id) set({ hover: id })
  },
  closePanel: () => set({ panelOpen: false }),
  setSheetExpanded: (v) => set({ sheetExpanded: v }),

  togglePause: () => set((s) => ({ paused: !s.paused })),
  // Memilih kecepatan tidak melepas jeda: jeda hanya diatur tombol putar/jeda.
  setTimeScale: (v) => set({ timeScale: v }),
  resetDate: () => {
    SIM.days = 0
  },
  setTimeDir: (d) => set({ timeDir: d }),
  setDate: (d) => {
    SIM.days = (d.getTime() - SIM.startDate.getTime()) / 86400000
  },
  setVolume: (v) => set({ volume: v }),

  toggle: (key) => set((s) => ({ [key]: !s[key] }) as Partial<AppState>),
  setScaleMode: (m) => set({ scaleMode: m }),
  setQuality: (q) => set({ quality: q }),
  setAutoQuality: (q, notice) =>
    set((s) => ({
      autoQuality: q,
      qualityNotice: notice ? { text: `Kualitas otomatis: ${QUALITY_LABEL[q]}`, seq: (s.qualityNotice?.seq ?? 0) + 1 } : s.qualityNotice,
    })),
  setFullscreen: (v) => set({ isFullscreen: v }),
  setReducedMotion: (v) => set({ reducedMotion: v }),
  openModal: (m) => set({ modal: m }),
  setCompare: (slot, id) =>
    set((s) => {
      const c: [string, string] = [...s.compare]
      c[slot] = id
      return { compare: c }
    }),

  startTour: () => {
    const s = get()
    set({
      tour: { active: true, paused: false, index: 0, phase: 'terbang' },
      focus: TOUR_ORDER[0],
      flightTarget: TOUR_ORDER[0],
      flightSeq: s.flightSeq + 1,
      panelOpen: false,
      modal: null,
    })
  },
  pauseTour: () => set((s) => ({ tour: { ...s.tour, paused: true } })),
  resumeTour: () => set((s) => ({ tour: { ...s.tour, paused: false } })),
  tourStep: (dir) => {
    const s = get()
    if (!s.tour.active) return
    const index = s.tour.index + dir
    if (index < 0) return
    if (index >= TOUR_ORDER.length) {
      // Tur selesai: kembali ke tampilan seluruh tata surya.
      get().overview()
      return
    }
    set({
      tour: { ...s.tour, index, phase: 'terbang' },
      focus: TOUR_ORDER[index],
      flightTarget: TOUR_ORDER[index],
      flightSeq: s.flightSeq + 1,
    })
  },
  stopTour: () => {
    const s = get()
    // Berhenti: tetap di planet saat ini dan buka panel lengkapnya.
    set({ tour: { ...s.tour, active: false, paused: false }, panelOpen: s.focus !== null })
  },
  setTourPhase: (p) => set((s) => ({ tour: { ...s.tour, phase: p } })),
}))

export function resolvedQuality(s: Pick<AppState, 'quality' | 'autoQuality'>): ResolvedQuality {
  return s.quality === 'otomatis' ? s.autoQuality : s.quality
}
