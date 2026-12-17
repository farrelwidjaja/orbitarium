import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { MOONS, type MoonInfo } from '../data/moons'
import { SMALL_BODIES, type SmallBody } from '../data/small'
import { SIM } from '../state/sim'
import { resolvedQuality, useApp, type ResolvedQuality } from '../state/store'
import { surfaceMaterial } from './materials'
import { useBodyPointer } from './useBodyPointer'

const HOVER = new THREE.Color('#FF6B1A')
const MOON_SEG: Record<ResolvedQuality, number> = { rendah: 20, sedang: 32, tinggi: 40, ultra: 56 }
const _cam = new THREE.Vector3()

/** Satelit tampil kalau kamera cukup dekat dengan planet induknya, atau kalau ia sedang dipilih. */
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

function Moon({ moon }: { moon: MoonInfo }) {
  const quality = useApp(resolvedQuality)
  const group = useRef<THREE.Group>(null)
  const body = useRef<THREE.Mesh>(null)
  const hit = useRef<THREE.Mesh>(null)
  const pointer = useBodyPointer(moon.id, hit)
  const mat = useMemo(() => surfaceMaterial(moon.surface, quality, moon.color), [moon, quality])
  const glow = useRef(0)
  const seg = MOON_SEG[quality]

  useFrame((state, rawDt) => {
    const g = group.current
    if (!g) return
    const dt = Math.min(rawDt, 0.1)
    const vis = moonVisible(moon, state.camera.getWorldPosition(_cam))
    g.visible = vis
    if (!vis) return
    const r = SIM.radii[moon.id]
    g.position.copy(SIM.positions[moon.id])
    // Terkunci pasang surut: satu sisi selalu menghadap planet induk.
    g.lookAt(SIM.positions[moon.parent])
    if (body.current) body.current.scale.set(r * (moon.shape?.[0] ?? 1), r * (moon.shape?.[1] ?? 1), r * (moon.shape?.[2] ?? 1))
    if (hit.current) hit.current.scale.setScalar(r * pointer.hitScale(r))
    const s = useApp.getState()
    const target = s.hover === moon.id ? 1 : s.focus === moon.id ? 0.35 : 0
    glow.current += (target - glow.current) * Math.min(1, dt * 8)
    // Material dipakai bersama satelit sejenis, jadi pendar hanya diubah saat benar-benar disorot.
    if (glow.current > 0.01 || target > 0) mat.emissive.copy(HOVER).multiplyScalar(glow.current * 0.22)
    else if (mat.emissive.r !== 0) mat.emissive.setRGB(0, 0, 0)
  })

  return (
    <group ref={group} name={moon.id}>
      <mesh ref={body} material={mat}>
        <sphereGeometry args={[1, seg, Math.round(seg * 0.75)]} />
      </mesh>
      <mesh ref={hit} {...pointer.handlers}>
        <sphereGeometry args={[1, 12, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  )
}

export function Moons() {
  return (
    <>
      {MOONS.map((m) => (
        <Moon key={m.id} moon={m} />
      ))}
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Komet: inti, koma, ekor debu melengkung, dan ekor ion lurus.         */
/* ------------------------------------------------------------------ */
function glowTexture() {
  const size = 128
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')!
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  grd.addColorStop(0, 'rgba(235,245,255,0.95)')
  grd.addColorStop(0.2, 'rgba(180,215,255,0.45)')
  grd.addColorStop(0.55, 'rgba(140,190,255,0.12)')
  grd.addColorStop(1, 'rgba(120,170,255,0)')
  g.fillStyle = grd
  g.fillRect(0, 0, size, size)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

const TAIL_COUNT: Record<ResolvedQuality, number> = { rendah: 260, sedang: 520, tinggi: 900, ultra: 1400 }

/** Keaktifan komet (0..1): mulai aktif sekitar 4 SA dan memuncak dekat Matahari. */
export function cometActivity(au: number) {
  return THREE.MathUtils.clamp(Math.pow(Math.max(0, (4.2 - au) / 3.6), 1.4), 0, 1)
}

function CometTail({ id, kind }: { id: string; kind: 'dust' | 'ion' }) {
  const quality = useApp(resolvedQuality)
  const count = TAIL_COUNT[quality]
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const t = new Float32Array(count)
    const off = new Float32Array(count * 3)
    let seed = kind === 'dust' ? 3 : 17
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    for (let i = 0; i < count; i++) {
      t[i] = rnd()
      // Sebaran berbentuk bola agar ekor tampak lembut, bukan garis.
      const u = rnd() * 2 - 1
      const a = rnd() * Math.PI * 2
      const rr = Math.sqrt(rnd())
      const s = Math.sqrt(1 - u * u)
      off.set([Math.cos(a) * s * rr, u * rr, Math.sin(a) * s * rr], i * 3)
    }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
    g.setAttribute('aT', new THREE.BufferAttribute(t, 1))
    g.setAttribute('aOff', new THREE.BufferAttribute(off, 3))
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6)
    return g
  }, [count, kind])
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uPos: { value: new THREE.Vector3() },
          uAnti: { value: new THREE.Vector3(1, 0, 0) },
          uVel: { value: new THREE.Vector3(0, 0, 1) },
          uLen: { value: 0 },
          uAct: { value: 0 },
          uTime: { value: 0 },
          uPx: { value: 1 },
          uIon: { value: kind === 'ion' ? 1 : 0 },
        },
        vertexShader: /* glsl */ `
          attribute float aT; attribute vec3 aOff;
          uniform vec3 uPos; uniform vec3 uAnti; uniform vec3 uVel; uniform float uLen; uniform float uAct;
          uniform float uTime; uniform float uPx; uniform float uIon;
          varying float vA;
          void main(){
            float t = fract(aT + uTime*(uIon>0.5?0.12:0.05));
            vec3 p;
            if(uIon>0.5){
              // Ekor ion: lurus menjauhi Matahari, sempit, didorong angin Matahari.
              p = uPos + uAnti*t*uLen*1.25 + aOff*(0.04 + t*0.12)*uLen*0.12;
            } else {
              // Ekor debu: melengkung tertinggal di belakang arah gerak, lebih lebar.
              vec3 dir = normalize(uAnti - uVel*t*0.55);
              p = uPos + dir*t*uLen + aOff*(0.05 + t*0.5)*uLen*0.14;
            }
            vec4 mv = modelViewMatrix*vec4(p,1.0);
            vA = pow(1.0 - t, 1.5) * uAct * smoothstep(0.0, 0.04, t);
            gl_PointSize = clamp((uIon>0.5?2.2:3.4) * uPx * 60.0 / -mv.z, 1.0, 18.0);
            gl_Position = projectionMatrix*mv;
          }`,
        fragmentShader: /* glsl */ `
          uniform float uIon; varying float vA;
          void main(){
            float d = length(gl_PointCoord-0.5);
            float a = smoothstep(0.5,0.0,d)*vA*0.55;
            vec3 col = uIon>0.5 ? vec3(0.45,0.68,1.0) : vec3(1.0,0.92,0.78);
            gl_FragColor = vec4(col*a, a);
          }`,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [kind],
  )
  useFrame((state, dt) => {
    const P = SIM.positions[id]
    const au = SIM.sunDistanceAU[id]
    const act = cometActivity(au)
    const u = mat.uniforms
    u.uPos.value.copy(P)
    u.uAnti.value.copy(P).normalize()
    u.uVel.value.copy(SIM.velocities[id])
    // Ekor memanjang saat dekat Matahari. Panjangnya skala visual, bukan jutaan km sebenarnya.
    u.uLen.value = act * (kind === 'ion' ? 11 : 8) * (1 + SIM.mix * 3)
    u.uAct.value = act
    u.uTime.value += dt
    u.uPx.value = state.viewport.dpr
  })
  return <points geometry={geo} material={mat} frustumCulled={false} renderOrder={3} />
}

function SmallBodyMesh({ b }: { b: SmallBody }) {
  const quality = useApp(resolvedQuality)
  const group = useRef<THREE.Group>(null)
  const core = useRef<THREE.Mesh>(null)
  const coma = useRef<THREE.Sprite>(null)
  const hit = useRef<THREE.Mesh>(null)
  const pointer = useBodyPointer(b.id, hit)
  const isComet = b.type === 'komet'
  const mat = useMemo(() => surfaceMaterial(isComet ? 'comet' : 'rocky', quality, b.color), [b, quality, isComet])
  const glowTex = useMemo(() => (isComet ? glowTexture() : null), [isComet])
  const glow = useRef(0)

  useFrame((_, rawDt) => {
    const g = group.current
    if (!g) return
    const s = useApp.getState()
    const show = smallVisible(b)
    g.visible = show
    if (!show) return
    const dt = Math.min(rawDt, 0.1)
    const r = SIM.radii[b.id]
    g.position.copy(SIM.positions[b.id])
    if (core.current) {
      core.current.scale.set(r * (b.shape?.[0] ?? 1), r * (b.shape?.[1] ?? 1), r * (b.shape?.[2] ?? 1))
      core.current.rotation.y += dt * 0.3
    }
    if (coma.current) {
      const act = cometActivity(SIM.sunDistanceAU[b.id])
      coma.current.scale.setScalar(r * (3 + act * 14))
      ;(coma.current.material as THREE.SpriteMaterial).opacity = 0.18 + act * 0.8
    }
    if (hit.current) hit.current.scale.setScalar(r * pointer.hitScale(r))
    const target = s.hover === b.id ? 1 : s.focus === b.id ? 0.35 : 0
    glow.current += (target - glow.current) * Math.min(1, dt * 8)
    mat.emissive.copy(HOVER).multiplyScalar(glow.current * 0.3)
  })

  return (
    <>
      <group ref={group} name={b.id}>
        <mesh ref={core} material={mat}>
          <icosahedronGeometry args={[1, quality === 'rendah' ? 2 : 3]} />
        </mesh>
        {glowTex && (
          <sprite ref={coma}>
            <spriteMaterial map={glowTex} blending={THREE.AdditiveBlending} depthWrite={false} transparent />
          </sprite>
        )}
        <mesh ref={hit} {...pointer.handlers}>
          <sphereGeometry args={[1, 12, 8]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>
      {isComet && <CometTails id={b.id} />}
    </>
  )
}

function CometTails({ id }: { id: string }) {
  const show = useApp((s) => s.showComets || s.focus === id)
  if (!show) return null
  return (
    <>
      <CometTail id={id} kind="dust" />
      <CometTail id={id} kind="ion" />
    </>
  )
}

export function SmallBodies() {
  return (
    <>
      {SMALL_BODIES.map((b) => (
        <SmallBodyMesh key={b.id} b={b} />
      ))}
    </>
  )
}
