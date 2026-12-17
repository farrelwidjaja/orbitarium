import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { MOONS } from '../data/moons'
import { DAYS_PER_SECOND, SIM, spinTimeFactor, updateAllPositions, visualMoonRate } from '../state/sim'
import { useApp } from '../state/store'

/** Lama singgah di tiap planet saat Tur Sinematik (detik). */
export const TOUR_DWELL = 7

/**
 * Menggerakkan waktu simulasi, transisi mode skala, dan timer Tur Sinematik.
 * Berjalan paling awal di setiap frame sehingga semua objek memakai posisi yang sama.
 */
export function SimDriver() {
  const dwell = useRef(0)
  const lastTourKey = useRef('')
  const frames = useRef({ n: 0, t: 0 })

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1)
    const s = useApp.getState()

    if (!s.paused) SIM.days += dt * DAYS_PER_SECOND * s.timeScale * s.timeDir
    // Rotasi, orbit satelit, dan pita awan memakai laju visual yang dipadatkan.
    const f = s.paused ? 0 : spinTimeFactor(s.timeScale) * s.timeDir
    for (const m of MOONS) SIM.moonAngles[m.id] += visualMoonRate(m.periodDays) * (m.retrograde ? -1 : 1) * f * dt
    SIM.shaderTime.value += f * dt

    const targetMix = s.scaleMode === 'realistis' ? 1 : 0
    if (SIM.mix !== targetMix) {
      const speed = s.reducedMotion ? 6 : 1.4
      const d = targetMix - SIM.mix
      SIM.mix = Math.abs(d) < 0.001 ? targetMix : SIM.mix + d * Math.min(1, dt * speed)
    }
    updateAllPositions()

    // Tur: hitung waktu singgah, lalu lanjut ke planet berikutnya.
    const t = s.tour
    const key = `${t.active}-${t.index}-${t.phase}`
    if (key !== lastTourKey.current) {
      lastTourKey.current = key
      dwell.current = 0
    }
    if (t.active && t.phase === 'singgah' && !t.paused) {
      dwell.current += dt
      const limit = s.reducedMotion ? TOUR_DWELL + 3 : TOUR_DWELL
      if (dwell.current >= limit) {
        dwell.current = 0
        s.tourStep(1)
      }
    }
    SIM.tourProgress =
      t.active && t.phase === 'singgah' ? Math.min(1, dwell.current / TOUR_DWELL) : 0

    // FPS rata-rata tiap detik.
    frames.current.n++
    frames.current.t += rawDt
    if (frames.current.t >= 1) {
      SIM.fps = frames.current.n / frames.current.t
      frames.current = { n: 0, t: 0 }
    }
  }, -2)

  return null
}
