import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { BODIES } from '../data/bodies'
import { resolvedQuality, useApp, type ResolvedQuality } from '../state/store'
import { CameraRig } from './CameraRig'
import { AsteroidBelt, OrbitLines, SkyNebula, SpaceDust, Starfield } from './Environment'
import { LabelDriver } from './LabelDriver'
import { SAFE } from './materials'
import { Moons, SmallBodies } from './Minor'
import { Planet } from './Planet'
import { SimDriver } from './SimDriver'
import { Sun } from './Sun'

const DPR: Record<ResolvedQuality, [number, number]> = { rendah: [1, 1], sedang: [1, 1.5], tinggi: [1, 1.75], ultra: [1, 2] }
const ORDER: ResolvedQuality[] = ['rendah', 'sedang', 'tinggi']

/**
 * Kualitas otomatis yang bisa turun dan naik lagi. Detik-detik awal diabaikan
 * (shader sedang dikompilasi, tekstur dimuat). Kualitas turun kalau rata-rata
 * FPS di bawah 40 selama 3 detik, dan naik lagi kalau di atas 57 selama 8 detik.
 * Batas atas: Tinggi di komputer, Sedang di HP. Ultra hanya bisa dipilih manual.
 */
function AdaptiveQuality() {
  const acc = useRef({ t: 0, frames: 0, warm: 0, good: 0, bad: 0, cool: 0 })
  useFrame((_, dt) => {
    const a = acc.current
    const s = useApp.getState()
    if (s.quality !== 'otomatis' || document.hidden) return
    a.warm += dt
    if (a.warm < 5 || dt > 0.5) return
    a.t += dt
    a.frames++
    if (a.t < 1) return
    const fps = a.frames / a.t
    a.t = 0
    a.frames = 0
    a.cool = Math.max(0, a.cool - 1)
    const coarse = window.matchMedia('(pointer: coarse)').matches
    const cap: ResolvedQuality = coarse || Math.min(window.innerWidth, window.innerHeight) < 600 ? 'sedang' : 'tinggi'
    const i = ORDER.indexOf(s.autoQuality === 'ultra' ? 'tinggi' : s.autoQuality)
    if (fps < 40) {
      a.bad++
      a.good = 0
    } else if (fps > 57) {
      a.good++
      a.bad = 0
    } else {
      a.good = 0
      a.bad = 0
    }
    if (a.cool > 0) return
    if (a.bad >= 3 && i > 0) {
      s.setAutoQuality(ORDER[i - 1], true)
      a.bad = 0
      a.cool = 6
    } else if (a.good >= 8 && i < ORDER.indexOf(cap)) {
      s.setAutoQuality(ORDER[i + 1], true)
      a.good = 0
      a.cool = 10
    }
  })
  return null
}

function Effects() {
  const quality = useApp(resolvedQuality)
  return (
    <EffectComposer multisampling={quality === 'ultra' ? 8 : quality === 'tinggi' ? 4 : 0} enableNormalPass={false}>
      <Bloom
        mipmapBlur
        luminanceThreshold={1}
        luminanceSmoothing={0.25}
        intensity={quality === 'rendah' ? 0.9 : 1.15}
        radius={0.75}
        levels={quality === 'rendah' ? 5 : 7}
      />
      <Vignette offset={0.28} darkness={0.55} />
    </EffectComposer>
  )
}

/** Memberi tahu UI bahwa adegan sudah dirender setidaknya sekali (shader sudah dikompilasi). */
function ReadySignal() {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  useEffect(() => {
    let raf = 0
    let frames = 0
    // Kompilasi shader lebih dulu agar intro tidak tersendat.
    try {
      gl.compile(scene, camera)
    } catch {
      /* lanjut saja, shader akan dikompilasi saat render */
    }
    const tick = () => {
      frames++
      if (frames > 3) useApp.getState().setReady()
      else raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [gl, scene, camera])
  return null
}

export function Scene() {
  const quality = useApp(resolvedQuality)
  const safe = useApp((s) => s.safeShaders)
  const down = useRef<{ x: number; y: number } | null>(null)

  return (
    <div
      className="scene"
      onPointerDown={(e) => (down.current = { x: e.clientX, y: e.clientY })}
    >
      <Canvas
        dpr={DPR[quality]}
        camera={{ fov: 45, near: 0.05, far: 40000, position: [0, 400, 900] }}
        gl={{ antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false }}
        onCreated={({ gl }) => {
          gl.debug.onShaderError = (ctx, _program, vs, fs) => {
            const log = `${ctx.getShaderInfoLog(vs) ?? ''}\n${ctx.getShaderInfoLog(fs) ?? ''}`.trim()
            window.__orbitErrors?.push(`shader: ${log.slice(0, 600)}`)
            console.warn('Orbitarium: shader ditolak GPU, beralih ke material sederhana.', log)
            if (!SAFE.on) {
              SAFE.on = true
              useApp.setState({ safeShaders: true })
            }
          }
          gl.setClearColor('#050507')
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.05
        }}
        onPointerMissed={(e) => {
          const d = down.current
          if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) return
          const s = useApp.getState()
          if (s.uiHidden) {
            s.toggle('uiHidden')
            return
          }
          if (s.focus && !s.tour.active) s.overview()
        }}
        aria-label="Ruang 3D tata surya. Seret untuk memutar, gulir atau cubit untuk memperbesar."
      >
        <SimDriver />
        <CameraRig />
        <ambientLight intensity={0.045} />
        <pointLight position={[0, 0, 0]} intensity={3.2} decay={0} color="#FFF1E0" />
        <SkyNebula />
        <Starfield />
        <SpaceDust />
        <Sun />
        <group key={safe ? 'aman' : 'penuh'}>
          {BODIES.filter((b) => b.id !== 'matahari').map((b) => (
            <Planet key={b.id} body={b} />
          ))}
          <Moons />
          <SmallBodies />
        </group>
        <AsteroidBelt />
        <OrbitLines />
        <LabelDriver />
        <Effects />
        <ReadySignal />
        <AdaptiveQuality />
      </Canvas>
    </div>
  )
}
