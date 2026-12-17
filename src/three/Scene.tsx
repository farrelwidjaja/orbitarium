import { PerformanceMonitor } from '@react-three/drei'
import { Canvas, useThree } from '@react-three/fiber'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { BODIES } from '../data/bodies'
import { resolvedQuality, useApp, type ResolvedQuality } from '../state/store'
import { CameraRig } from './CameraRig'
import { AsteroidBelt, OrbitLines, SpaceDust, Starfield } from './Environment'
import { LabelDriver } from './LabelDriver'
import { Planet } from './Planet'
import { SimDriver } from './SimDriver'
import { Sun } from './Sun'

const DPR: Record<ResolvedQuality, [number, number]> = { rendah: [1, 1], sedang: [1, 1.5], tinggi: [1, 2] }
const ORDER: ResolvedQuality[] = ['rendah', 'sedang', 'tinggi']

function Effects() {
  const quality = useApp(resolvedQuality)
  return (
    <EffectComposer multisampling={quality === 'tinggi' ? 4 : 0} enableNormalPass={false}>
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
  const qualitySetting = useApp((s) => s.quality)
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
        <Starfield />
        <SpaceDust />
        <Sun />
        {BODIES.filter((b) => b.id !== 'matahari').map((b) => (
          <Planet key={b.id} body={b} />
        ))}
        <AsteroidBelt />
        <OrbitLines />
        <LabelDriver />
        <Effects />
        <ReadySignal />
        {qualitySetting === 'otomatis' && (
          <PerformanceMonitor
            flipflops={3}
            onDecline={() => {
              const s = useApp.getState()
              const i = ORDER.indexOf(s.autoQuality)
              if (i > 0) s.setAutoQuality(ORDER[i - 1])
            }}
          />
        )}
      </Canvas>
    </div>
  )
}
