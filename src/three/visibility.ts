import type * as THREE from 'three'
import type { MoonInfo } from '../data/moons'
import type { SmallBody } from '../data/small'
import { SIM } from '../state/sim'
import { useApp } from '../state/store'

/** Satelit tampil saat sakelar Satelit aktif dan kamera cukup dekat dengan planet induknya. */
export function moonVisible(m: MoonInfo, camPos: THREE.Vector3) {
  const s = useApp.getState()
  if (s.focus === m.id) return true
  if (!s.showMoons) return false
  const pr = SIM.radii[m.parent]
  return camPos.distanceTo(SIM.positions[m.parent]) < pr * 42 || s.focus === m.parent
}

/** Komet dan asteroid tampil sesuai sakelar Komet atau Asteroid, atau saat dipilih. */
export function smallVisible(b: SmallBody) {
  const s = useApp.getState()
  if (s.focus === b.id) return true
  return b.type === 'komet' ? s.showComets : s.showBelt
}

