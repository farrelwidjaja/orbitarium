import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import type { Body } from '../data/types'
import { SIM, spinTimeFactor, visualSpinRate } from '../state/sim'
import { resolvedQuality, useApp, type ResolvedQuality } from '../state/store'
import { atmosphereMaterial, earthMaterial, surfaceMaterial, type EarthMaps } from './materials'
import { Rings } from './Rings'
import { useBodyPointer } from './useBodyPointer'

export const SEGMENTS: Record<ResolvedQuality, number> = { rendah: 32, sedang: 48, tinggi: 64, ultra: 96 }
const HOVER = new THREE.Color('#FF6B1A')

/** Ukuran citra Bumi per kualitas (lebar piksel / 1024). Kualitas rendah memakai 1K. */
const EARTH_SIZE: Record<ResolvedQuality, { color: number; data: number }> = {
  rendah: { color: 1, data: 1 },
  sedang: { color: 2, data: 1 },
  tinggi: { color: 4, data: 2 },
  ultra: { color: 4, data: 2 },
}

/** Memuat citra Bumi secara bertahap. Selama belum siap, Bumi memakai permukaan prosedural. */
function useEarthMaps(enabled: boolean, quality: ResolvedQuality) {
  const gl = useThree((s) => s.gl)
  const [maps, setMaps] = useState<EarthMaps | null>(null)
  useEffect(() => {
    if (!enabled) return
    let alive = true
    const size = EARTH_SIZE[quality]
    const loader = new THREE.TextureLoader()
    const aniso = Math.min(8, gl.capabilities.getMaxAnisotropy())
    const load = (name: string, srgb: boolean) =>
      loader.loadAsync(`/textures/earth/${name}.webp`).then((t) => {
        t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
        t.anisotropy = aniso
        return t
      })
    Promise.all([
      load(`day-${size.color}k`, true),
      load(`night-${size.color}k`, true),
      load(`water-${size.data}k`, false),
      load(`topo-${size.data}k`, false),
    ])
      .then(([day, night, water, topo]) => {
        if (!alive) {
          ;[day, night, water, topo].forEach((t) => t.dispose())
          return
        }
        setMaps((old) => {
          if (old) Object.values(old).forEach((t) => t.dispose())
          return { day, night, water, topo }
        })
      })
      .catch((err) => {
        // Kalau citra gagal dimuat, Bumi tetap tampil dengan permukaan prosedural.
        window.__orbitErrors?.push(`tekstur bumi: ${String(err)}`)
      })
    return () => {
      alive = false
    }
  }, [enabled, quality, gl])
  return maps
}

export function Planet({ body }: { body: Body }) {
  const quality = useApp(resolvedQuality)
  const orbitGroup = useRef<THREE.Group>(null)
  const scaled = useRef<THREE.Group>(null)
  const spin = useRef<THREE.Mesh>(null)
  const clouds = useRef<THREE.Mesh>(null)
  const hit = useRef<THREE.Mesh>(null)
  const glow = useRef(0)
  const pointer = useBodyPointer(body.id, hit)

  const seg = SEGMENTS[quality]
  const procedural = useMemo(
    () =>
      surfaceMaterial(body.surface, quality, body.color, {
        ringShadow: body.rings?.style === 'saturn' ? { inner: body.rings.inner, outer: body.rings.outer } : undefined,
      }),
    [body, quality],
  )
  const earthMaps = useEarthMaps(body.id === 'bumi', quality)
  const textured = useMemo(() => (earthMaps ? earthMaterial(earthMaps) : null), [earthMaps])
  useEffect(() => () => textured?.dispose(), [textured])
  const mat = textured ?? procedural

  const cloudMat = useMemo(() => (body.clouds ? surfaceMaterial('clouds', quality, '#ffffff') : null), [body, quality])
  const atmoMat = useMemo(
    () => (body.atmosphere ? atmosphereMaterial(body.atmosphere.color, body.atmosphere.strength) : null),
    [body],
  )
  const tilt = THREE.MathUtils.degToRad(body.tiltDeg)
  const spinRate = visualSpinRate(body.rotationHours)

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1)
    const s = useApp.getState()
    const f = s.paused ? 0 : spinTimeFactor(s.timeScale) * s.timeDir
    const r = SIM.radii[body.id]
    orbitGroup.current?.position.copy(SIM.positions[body.id])
    scaled.current?.scale.setScalar(r)
    if (spin.current) spin.current.rotation.y += spinRate * f * dt
    if (clouds.current) clouds.current.rotation.y += spinRate * f * dt * 1.25
    if (hit.current) hit.current.scale.setScalar(pointer.hitScale(r))

    // Pendar saat disorot atau dipilih.
    const target = s.hover === body.id ? 1 : s.focus === body.id ? 0.35 : 0
    glow.current += (target - glow.current) * Math.min(1, dt * 8)
    mat.emissive.copy(HOVER).multiplyScalar(glow.current * 0.22)
  })

  return (
    <group ref={orbitGroup} name={body.id}>
      <group ref={scaled}>
        <group rotation-z={-tilt}>
          <mesh ref={spin} material={mat}>
            <sphereGeometry args={[1, seg, Math.round(seg * 0.75)]} />
          </mesh>
          {cloudMat && (
            <mesh ref={clouds} material={cloudMat} scale={1.012}>
              <sphereGeometry args={[1, seg, Math.round(seg * 0.75)]} />
            </mesh>
          )}
          {atmoMat && (
            <mesh material={atmoMat} scale={1.045}>
              <sphereGeometry args={[1, seg, Math.round(seg * 0.75)]} />
            </mesh>
          )}
          {body.rings && <Rings body={body} />}
        </group>
        <mesh ref={hit} {...pointer.handlers}>
          <sphereGeometry args={[1, 16, 12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>
    </group>
  )
}
