import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { Body } from '../data/types'
import { SIM, spinTimeFactor, visualMoonRate, visualSpinRate } from '../state/sim'
import { resolvedQuality, useApp } from '../state/store'
import { atmosphereMaterial, surfaceMaterial } from './materials'
import { Rings } from './Rings'
import { useBodyPointer } from './useBodyPointer'

const SEGMENTS = { rendah: 32, sedang: 48, tinggi: 64 } as const
const HOVER = new THREE.Color('#FF6B1A')

export function Planet({ body }: { body: Body }) {
  const quality = useApp(resolvedQuality)
  const orbitGroup = useRef<THREE.Group>(null)
  const scaled = useRef<THREE.Group>(null)
  const spin = useRef<THREE.Mesh>(null)
  const clouds = useRef<THREE.Mesh>(null)
  const hit = useRef<THREE.Mesh>(null)
  const moonRefs = useRef<(THREE.Group | null)[]>([])
  const moonAngles = useRef<number[]>(body.moons?.map((m) => m.phase) ?? [])
  const glow = useRef(0)
  const pointer = useBodyPointer(body.id, hit)

  const seg = SEGMENTS[quality]
  const mat = useMemo(() => surfaceMaterial(body.surface, quality, body.color), [body, quality])
  const cloudMat = useMemo(() => (body.clouds ? surfaceMaterial('clouds', quality, '#ffffff') : null), [body, quality])
  const atmoMat = useMemo(
    () => (body.atmosphere ? atmosphereMaterial(body.atmosphere.color, body.atmosphere.strength) : null),
    [body],
  )
  const moonMats = useMemo(
    () => body.moons?.map((m) => surfaceMaterial(m.surface, quality, '#9a948c')) ?? [],
    [body, quality],
  )
  const tilt = THREE.MathUtils.degToRad(body.tiltDeg)
  const spinRate = visualSpinRate(body.rotationHours)

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1)
    const s = useApp.getState()
    const f = s.paused ? 0 : spinTimeFactor(s.timeScale)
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

    body.moons?.forEach((m, i) => {
      moonAngles.current[i] += visualMoonRate(m.periodDays) * f * dt
      const g = moonRefs.current[i]
      if (g) {
        const a = moonAngles.current[i]
        g.position.set(Math.cos(a) * m.orbit, 0, -Math.sin(a) * m.orbit)
        g.updateWorldMatrix(true, false)
        g.getWorldPosition((SIM.moonPositions[m.id] ??= new THREE.Vector3()))
      }
    })
  })

  const moons = body.moons?.map((m, i) => (
    <group key={m.id} ref={(el) => void (moonRefs.current[i] = el)}>
      <mesh material={moonMats[i]} scale={m.size} rotation-y={m.phase}>
        <sphereGeometry args={[1, 32, 24]} />
      </mesh>
    </group>
  ))
  // Bulan Bumi kira-kira di bidang ekliptika, bulan lain di bidang khatulistiwa planetnya.
  const moonsInEquator = body.id !== 'bumi'

  return (
    <group ref={orbitGroup} name={body.id}>
      <group ref={scaled}>
        <group rotation-z={-tilt}>
          <mesh ref={spin} material={mat}>
            <sphereGeometry args={[1, seg, Math.round(seg * 0.75)]} />
          </mesh>
          {cloudMat && (
            <mesh ref={clouds} material={cloudMat} scale={1.015}>
              <sphereGeometry args={[1, seg, Math.round(seg * 0.75)]} />
            </mesh>
          )}
          {atmoMat && (
            <mesh material={atmoMat} scale={1.045}>
              <sphereGeometry args={[1, seg, Math.round(seg * 0.75)]} />
            </mesh>
          )}
          {body.rings && <Rings body={body} />}
          {moonsInEquator && moons}
        </group>
        {!moonsInEquator && <group rotation-z={THREE.MathUtils.degToRad(5.1)}>{moons}</group>}
        <mesh ref={hit} {...pointer.handlers}>
          <sphereGeometry args={[1, 16, 12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>
    </group>
  )
}
