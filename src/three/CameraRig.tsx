import { useFrame, useThree } from '@react-three/fiber'
import gsap from 'gsap'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three-stdlib'
import { BODY_MAP } from '../data/bodies'
import { isBody, TARGET_MAP } from '../data/targets'
import type { BodyId } from '../data/types'
import { SIM, overviewExtent, systemExtent } from '../state/sim'
import { cometActivity } from './Minor'
import { useApp } from '../state/store'
import { layoutFor } from '../ui/layout'

const UP = new THREE.Vector3(0, 1, 0)

/** Faktor jarak kamera terhadap jari-jari benda saat mengikuti. */
const VIEW_FACTOR: Partial<Record<BodyId, number>> = {
  matahari: 4.6,
  bumi: 4.6,
  jupiter: 6.6,
  saturnus: 6.4,
  uranus: 5.2,
}

export function viewDistance(id: string, radius: number, aspect: number) {
  let base = (isBody(id) ? (VIEW_FACTOR[id] ?? 4.4) : 5) * radius
  const t = TARGET_MAP[id]
  if (t?.group === 'komet') {
    // Mundur cukup jauh agar ekor komet ikut terlihat.
    const act = cometActivity(SIM.sunDistanceAU[id] ?? 5)
    base = Math.max(radius * 6, 2.2 + act * 9 * (1 + SIM.mix * 3))
  }
  // Layar potret (HP) punya bidang pandang horizontal sempit, jadi mundur sedikit.
  return base * Math.max(1, 0.95 / aspect)
}

/** Pose kamera untuk melihat seluruh tata surya. */
export function overviewPose(mix: number, aspect: number, out: { pos: THREE.Vector3; target: THREE.Vector3 }, fov = 45) {
  // Ikhtisar memakai jarak orbit Pluto, supaya Pluto dan seluruh orbit luar ikut terlihat.
  const E = overviewExtent(mix)
  const portrait = THREE.MathUtils.clamp((1.2 - aspect) / 0.7, 0, 1)
  const elev = THREE.MathUtils.degToRad(THREE.MathUtils.lerp(30, 52, portrait))
  const tanV = Math.tan(THREE.MathUtils.degToRad(fov / 2))
  const tanH = tanV * aspect
  // Jarak dipilih supaya lingkaran orbit terluar muat secara horizontal dan vertikal.
  const fitH = (E * 1.08) / tanH
  const fitV = (E * 1.08 * Math.sin(elev) + E * 0.12) / tanV
  const D = THREE.MathUtils.clamp(Math.max(fitH, fitV), E * 1.1, E * 2.6)
  out.target.set(0, 0, 0)
  out.pos.set(0, Math.sin(elev) * D, Math.cos(elev) * D)
  return out
}

/** Pose awal intro: jauh di atas dan di samping, lalu kamera terbang masuk. */
function introStartPose(aspect: number) {
  const o = overviewPose(0, aspect, { pos: new THREE.Vector3(), target: new THREE.Vector3() })
  return o.pos.clone().multiplyScalar(3.6).applyAxisAngle(UP, -0.9).add(new THREE.Vector3(0, 260, 0))
}

interface Flight {
  to: string
  fromPos: THREE.Vector3
  fromTarget: THREE.Vector3
  dir: THREE.Vector3
  p: { t: number }
  tween: gsap.core.Tween
  done: boolean
}

export function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const gl = useThree((s) => s.gl)
  const size = useThree((s) => s.size)
  const controls = useMemo(() => {
    const c = new OrbitControls(camera, gl.domElement)
    c.enableDamping = true
    c.dampingFactor = 0.075
    c.rotateSpeed = 0.55
    c.zoomSpeed = 0.9
    c.panSpeed = 0.7
    c.screenSpacePanning = true
    c.minDistance = 10
    c.maxDistance = 600
    c.enabled = false
    return c
  }, [camera, gl])

  const flight = useRef<Flight | null>(null)
  const following = useRef<string | null>(null)
  const lastPos = useRef(new THREE.Vector3())
  const lastRadius = useRef(1)
  const lastExtent = useRef(systemExtent(0))
  const introStarted = useRef(false)
  const tmp = useMemo(
    () => ({ endPos: new THREE.Vector3(), endTarget: new THREE.Vector3(), ctrl: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3(), pose: { pos: new THREE.Vector3(), target: new THREE.Vector3() } }),
    [],
  )

  useEffect(() => () => controls.dispose(), [controls])

  // Klik kanan dipakai untuk menggeser pandangan, jadi menu konteks browser dimatikan
  // di area adegan, termasuk saat kamera sedang terbang.
  useEffect(() => {
    const el = gl.domElement
    const stop = (e: Event) => e.preventDefault()
    el.addEventListener('contextmenu', stop)
    return () => el.removeEventListener('contextmenu', stop)
  }, [gl])

  // Pose awal sebelum intro.
  useEffect(() => {
    camera.position.copy(introStartPose(size.width / size.height))
    controls.target.set(0, 0, 0)
    camera.lookAt(0, 0, 0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const startFlight = (to: string, opts?: { duration?: number }) => {
    flight.current?.tween.kill()
    const s = useApp.getState()
    const fromPos = camera.position.clone()
    const fromTarget = controls.target.clone()
    const dir = new THREE.Vector3()
    if (to !== 'ikhtisar') {
      if (to === 'matahari') {
        dir.copy(fromPos).sub(fromTarget).normalize()
        dir.y = Math.max(dir.y, 0.25)
        dir.normalize()
      } else {
        // Datang dari sisi yang terkena Matahari, sedikit menyamping dan dari atas,
        // supaya garis terminator siang-malam terlihat sinematik.
        const P = SIM.positions[to]
        const toSun = P.clone().negate().setY(0).normalize()
        const side = new THREE.Vector3().crossVectors(UP, toSun).normalize()
        dir.copy(toSun).multiplyScalar(0.62).addScaledVector(side, 0.68).addScaledVector(UP, 0.36).normalize()
      }
    }
    const distance = to === 'ikhtisar' ? camera.position.length() : fromPos.distanceTo(SIM.positions[to])
    const base = THREE.MathUtils.clamp(1.7 + Math.log10(1 + distance) * 0.7, 1.8, 3.6)
    const duration = opts?.duration ?? (s.reducedMotion ? 0.7 : base)
    following.current = null
    controls.enabled = false
    // Buang sisa momentum geser/putar dari OrbitControls. Tanpa ini, setelah
    // terbang ke ikhtisar kamera masih "meluncur" sedikit dan posenya tidak standar.
    controls.enableDamping = false
    controls.update()
    controls.enableDamping = true
    const p = { t: 0 }
    const f: Flight = {
      to,
      fromPos,
      fromTarget,
      dir,
      p,
      done: false,
      tween: gsap.to(p, {
        t: 1,
        duration,
        ease: s.reducedMotion ? 'power1.inOut' : 'power3.inOut',
        onComplete: () => {
          f.done = true
        },
      }),
    }
    flight.current = f
  }

  // Dengarkan perintah terbang dari UI.
  useEffect(
    () =>
      useApp.subscribe((s, prev) => {
        if (s.flightSeq !== prev.flightSeq) startFlight(s.flightTarget)
        if (s.introDone && !prev.introDone) startIntroFlight()
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  const startIntroFlight = () => {
    if (introStarted.current) return
    introStarted.current = true
    const rm = useApp.getState().reducedMotion
    startFlight('ikhtisar', { duration: rm ? 0.01 : 4.2 })
  }

  // Kalau intro sudah selesai sebelum adegan sempat dimuat, langsung terbang.
  useEffect(() => {
    const s = useApp.getState()
    if (!s.introDone) return
    if (s.focus) startFlight(s.focus, { duration: 0.01 })
    else startIntroFlight()
    introStarted.current = true
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1)
    const s = useApp.getState()
    const aspect = size.width / size.height
    const extent = systemExtent(SIM.mix)

    const f = flight.current
    if (f) {
      const t = f.p.t
      if (f.to === 'ikhtisar') {
        overviewPose(SIM.mix, aspect, tmp.pose, camera.fov)
        tmp.endPos.copy(tmp.pose.pos)
        tmp.endTarget.copy(tmp.pose.target)
      } else {
        const P = SIM.positions[f.to]
        const r = SIM.radii[f.to]
        tmp.endTarget.copy(P)
        // Saat tur, kamera mundur sedikit agar planet besar (Jupiter, Saturnus) tidak
        // terpotong di atas kartu tur, terutama di layar HP.
        const tourZoom = s.tour.active ? (aspect < 1 ? 1.45 : 1.15) : 1
        tmp.endPos.copy(P).addScaledVector(f.dir, viewDistance(f.to, r, aspect) * tourZoom)
      }
      // Lintasan melengkung (kurva Bezier kuadrat) yang naik di tengah jalan.
      const span = f.fromPos.distanceTo(tmp.endPos)
      tmp.ctrl.copy(f.fromPos).add(tmp.endPos).multiplyScalar(0.5).addScaledVector(UP, span * 0.22)
      const u = 1 - t
      tmp.a.copy(f.fromPos).multiplyScalar(u * u).addScaledVector(tmp.ctrl, 2 * u * t).addScaledVector(tmp.endPos, t * t)
      // Arah pandang menoleh lebih dulu ke tujuan, seperti kamera film.
      const look = 1 - Math.pow(1 - Math.min(1, t * 1.35), 3)
      tmp.b.copy(f.fromTarget).lerp(tmp.endTarget, look)
      camera.position.copy(tmp.a)
      controls.target.copy(tmp.b)
      camera.lookAt(tmp.b)
      if (f.done) {
        flight.current = null
        controls.enabled = true
        controls.enableDamping = false
        controls.update()
        controls.enableDamping = true
        if (f.to !== 'ikhtisar') {
          following.current = f.to
          lastPos.current.copy(SIM.positions[f.to])
          lastRadius.current = SIM.radii[f.to]
          if (s.tour.active && s.focus === f.to) s.setTourPhase('singgah')
        }
        lastExtent.current = extent
      }
    } else if (following.current) {
      const id = following.current
      if (s.focus !== id) following.current = null
      else {
        const P = SIM.positions[id]
        const r = SIM.radii[id]
        tmp.a.copy(P).sub(lastPos.current)
        camera.position.add(tmp.a)
        controls.target.add(tmp.a)
        const ratio = r / lastRadius.current
        if (Math.abs(ratio - 1) > 1e-6) {
          tmp.b.copy(camera.position).sub(controls.target).multiplyScalar(ratio)
          camera.position.copy(controls.target).add(tmp.b)
        }
        lastPos.current.copy(P)
        lastRadius.current = r
        const rings = isBody(id) ? BODY_MAP[id].rings : undefined
        controls.minDistance = r * (rings ? Math.max(1.7, rings.outer * 0.9) : 1.45)
        controls.maxDistance = extent * 3
      }
      lastExtent.current = extent
    } else {
      // Mode bebas: ikut membesar/mengecil saat mode skala berubah.
      const ratio = extent / lastExtent.current
      if (Math.abs(ratio - 1) > 1e-6) {
        camera.position.multiplyScalar(ratio)
        controls.target.multiplyScalar(ratio)
      }
      lastExtent.current = extent
      controls.minDistance = SIM.radii.matahari * 1.6
      controls.maxDistance = extent * 3.2
    }

    if (controls.enabled) controls.update()

    // Bidang dekat menyesuaikan jarak, supaya planet kecil di mode realistis tidak terpotong.
    const dist = camera.position.distanceTo(controls.target)
    const near = THREE.MathUtils.clamp(dist * 0.01, 0.002, 2)
    if (Math.abs(camera.near - near) / near > 0.05) {
      camera.near = near
      camera.updateProjectionMatrix()
    }

    // Geser pusat pandang agar planet tidak tertutup panel.
    const want = layoutFor(size.width, size.height, s)
    const k = Math.min(1, dt * 4)
    SIM.viewOffset.x += (want.x - SIM.viewOffset.x) * k
    SIM.viewOffset.y += (want.y - SIM.viewOffset.y) * k
    if (Math.abs(SIM.viewOffset.x) < 0.5 && Math.abs(SIM.viewOffset.y) < 0.5 && want.x === 0 && want.y === 0) {
      if (camera.view?.enabled) camera.clearViewOffset()
    } else {
      camera.setViewOffset(size.width, size.height, SIM.viewOffset.x, SIM.viewOffset.y, size.width, size.height)
    }
  }, -1)

  // Untuk uji otomatis dan tombol reset.
  useEffect(() => {
    const api = {
      cameraDistance: () => camera.position.distanceTo(controls.target),
      followTarget: () => following.current,
      flying: () => flight.current !== null,
      cameraPosition: () => camera.position.toArray(),
    }
    ;(window as unknown as { __orbitCam?: typeof api }).__orbitCam = api
  }, [camera, controls])

  return null
}
