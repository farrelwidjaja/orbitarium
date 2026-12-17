import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { BODIES } from '../data/bodies'
import { SMALL_BODIES, type SmallBody } from '../data/small'
import type { Body } from '../data/types'
import { NOISE } from './glsl'
import { beltRange, displayFromAU, orbitRadius, positionFromMeanAnomaly, SIM, systemExtent } from '../state/sim'
import { resolvedQuality, useApp } from '../state/store'

const COUNTS = {
  rendah: { stars: 2500, asteroids: 700, dust: 500 },
  sedang: { stars: 5000, asteroids: 1600, dust: 1100 },
  tinggi: { stars: 9000, asteroids: 3000, dust: 2000 },
  ultra: { stars: 14000, asteroids: 5000, dust: 3000 },
} as const

function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

/* ------------------------------------------------------------------ */
/* Bintang latar yang berkelip halus, dengan pita Bimasakti tipis.     */
/* ------------------------------------------------------------------ */
export function Starfield() {
  const quality = useApp(resolvedQuality)
  const count = COUNTS[quality].stars
  const geo = useMemo(() => {
    const r = rng(7)
    const pos = new Float32Array(count * 3)
    const col = new Float32Array(count * 3)
    const size = new Float32Array(count)
    const phase = new Float32Array(count)
    const tiltAxis = new THREE.Vector3(1, 0.2, 0).normalize()
    const v = new THREE.Vector3()
    for (let i = 0; i < count; i++) {
      const band = i < count * 0.35
      const u = r() * 2 - 1
      const th = r() * Math.PI * 2
      const y = band ? (r() + r() + r() - 1.5) * 0.12 : u
      const s = Math.sqrt(Math.max(0, 1 - y * y))
      v.set(Math.cos(th) * s, y, Math.sin(th) * s).applyAxisAngle(tiltAxis, 1.05)
      const R = 9000 + r() * 4000
      pos.set([v.x * R, v.y * R, v.z * R], i * 3)
      const temp = r()
      const c =
        temp < 0.15 ? [1.0, 0.78, 0.6] : temp < 0.3 ? [0.75, 0.85, 1.0] : temp < 0.4 ? [1.0, 0.9, 0.75] : [1, 1, 1]
      col.set(c, i * 3)
      size[i] = (band ? 0.7 : 1.0) * (0.6 + Math.pow(r(), 6) * 2.6)
      phase[i] = r() * Math.PI * 2
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
    g.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1))
    return g
  }, [count])

  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uPx: { value: 1 } },
        vertexShader: /* glsl */ `
          attribute float aSize; attribute float aPhase; attribute vec3 color;
          uniform float uTime; uniform float uPx;
          varying vec3 vC; varying float vA;
          void main(){
            vC = color;
            float tw = 0.75 + 0.25*sin(uTime*(0.6+fract(aPhase)*1.6) + aPhase*7.0);
            vA = tw;
            gl_PointSize = aSize*uPx*1.6;
            gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);
          }`,
        fragmentShader: /* glsl */ `
          varying vec3 vC; varying float vA;
          void main(){
            vec2 c = gl_PointCoord-0.5;
            float d = length(c);
            float a = smoothstep(0.5,0.0,d);
            gl_FragColor = vec4(vC*vA, a*vA);
          }`,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  )
  useFrame((state) => {
    mat.uniforms.uTime.value = state.clock.elapsedTime
    mat.uniforms.uPx.value = state.viewport.dpr
  })
  return <points geometry={geo} material={mat} frustumCulled={false} renderOrder={-1} />
}

/* ------------------------------------------------------------------ */
/* Debu antariksa lembut yang melayang di bidang tata surya.           */
/* ------------------------------------------------------------------ */
export function SpaceDust() {
  const quality = useApp(resolvedQuality)
  const count = COUNTS[quality].dust
  const ref = useRef<THREE.Points>(null)
  const geo = useMemo(() => {
    const r = rng(42)
    const pos = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const rad = 0.08 + Math.pow(r(), 0.7) * 1.25
      const a = r() * Math.PI * 2
      pos.set([Math.cos(a) * rad, (r() - 0.5) * 0.22 * (0.4 + rad), Math.sin(a) * rad], i * 3)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    return g
  }, [count])
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uPx: { value: 1 } },
        vertexShader: /* glsl */ `
          uniform float uPx; varying float vA;
          void main(){
            vec4 mv = modelViewMatrix*vec4(position,1.0);
            float d = -mv.z;
            gl_PointSize = clamp(260.0/d, 1.0, 6.0)*uPx;
            vA = clamp(d/60.0, 0.0, 1.0) * 0.22;
            gl_Position = projectionMatrix*mv;
          }`,
        fragmentShader: /* glsl */ `
          varying float vA;
          void main(){
            float d = length(gl_PointCoord-0.5);
            float a = smoothstep(0.5,0.0,d)*vA;
            gl_FragColor = vec4(vec3(1.0,0.78,0.6)*a, a);
          }`,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  )
  useFrame((state, dt) => {
    mat.uniforms.uPx.value = state.viewport.dpr
    const p = ref.current
    if (!p) return
    p.scale.setScalar(systemExtent(SIM.mix))
    p.rotation.y += dt * 0.004
  })
  return <points ref={ref} geometry={geo} material={mat} frustumCulled={false} />
}

/* ------------------------------------------------------------------ */
/* Sabuk asteroid dengan instancing, dibagi tiga cincin berkecepatan    */
/* berbeda agar terasa berlapis.                                       */
/* ------------------------------------------------------------------ */
const BELT_LAYERS = [
  { from: 0, to: 0.35, periodDays: 1300 },
  { from: 0.35, to: 0.7, periodDays: 1650 },
  { from: 0.7, to: 1, periodDays: 2050 },
]

function BeltLayer({ count, from, to, periodDays, seed }: { count: number; from: number; to: number; periodDays: number; seed: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const geo = useMemo(() => new THREE.IcosahedronGeometry(1, 0), [])
  // Sedikit cahaya sendiri dan pantulan lingkungan supaya sisi gelap asteroid tidak menjadi gumpalan hitam.
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#9a8a78', roughness: 0.95, flatShading: true, emissive: new THREE.Color('#2b2520'), emissiveIntensity: 0.55 }), [])
  useLayoutEffect(() => {
    const m = ref.current
    if (!m) return
    const r = rng(seed)
    const o = new THREE.Object3D()
    const c = new THREE.Color()
    for (let i = 0; i < count; i++) {
      const t = from + r() * (to - from)
      const a = r() * Math.PI * 2
      // jari-jari satuan 1..1.25 lalu diskalakan sesuai mode skala
      const rad = 1 + t * 0.25
      o.position.set(Math.cos(a) * rad, (r() - 0.5) * 0.035, Math.sin(a) * rad)
      o.rotation.set(r() * 6, r() * 6, r() * 6)
      const s = 0.0012 + Math.pow(r(), 3) * 0.006
      o.scale.set(s * (0.7 + r() * 0.6), s * (0.7 + r() * 0.6), s)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
      c.setHSL(0.07 + r() * 0.04, 0.12 + r() * 0.15, 0.32 + r() * 0.25)
      m.setColorAt(i, c)
    }
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }, [count, from, to, seed])
  useFrame(() => {
    const m = ref.current
    if (!m) return
    m.rotation.y = (SIM.days / periodDays) * Math.PI * 2
  })
  return <instancedMesh ref={ref} args={[geo, mat, count]} frustumCulled={false} />
}

export function AsteroidBelt() {
  const quality = useApp(resolvedQuality)
  const show = useApp((s) => s.showBelt)
  const group = useRef<THREE.Group>(null)
  const total = COUNTS[quality].asteroids
  useFrame(() => {
    const g = group.current
    if (!g) return
    const { inner } = beltRange(SIM.mix)
    // Skala sumbu Y lebih kecil supaya sabuk tetap pipih di mode realistis.
    g.scale.set(inner, inner * (SIM.mix > 0.5 ? 0.6 : 1), inner)
  })
  return (
    <group ref={group} visible={show}>
      {BELT_LAYERS.map((l, i) => (
        <BeltLayer key={`${quality}-${i}`} count={Math.round(total / 3)} {...l} seed={11 + i} />
      ))}
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Garis orbit tipis; orbit benda terpilih menyala oranye.             */
/* Garis memudar di sekitar bendanya sendiri, jadi tidak tampak         */
/* menembus planet atau cincinnya, dan tetap tertutup benda di depannya.*/
/* ------------------------------------------------------------------ */
const ORBIT_SEGMENTS = 256

function orbitMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color('#F7F3EC') },
      uOpacity: { value: 0.16 },
      uBody: { value: new THREE.Vector3() },
      uGap: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vW;
      void main(){
        vec4 w = modelMatrix*vec4(position,1.0);
        vW = w.xyz;
        gl_Position = projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uOpacity; uniform vec3 uBody; uniform float uGap;
      varying vec3 vW;
      void main(){
        float a = uOpacity * smoothstep(uGap, uGap*1.8, distance(vW, uBody));
        if(a < 0.002) discard;
        gl_FragColor = vec4(uColor, a);
      }`,
    transparent: true,
    depthWrite: false,
  })
}

function useOrbitHighlight(id: string, mat: THREE.ShaderMaterial, base: number) {
  const active = useRef(0)
  const orange = useMemo(() => new THREE.Color('#FF6B1A').multiplyScalar(1.6), [])
  const white = useMemo(() => new THREE.Color('#F7F3EC'), [])
  return (dt: number) => {
    const s = useApp.getState()
    const on = s.focus === id || s.hover === id ? 1 : 0
    active.current += (on - active.current) * Math.min(1, dt * 5)
    mat.uniforms.uColor.value.copy(white).lerp(orange, active.current)
    mat.uniforms.uOpacity.value = base + active.current * 0.7
    mat.uniforms.uBody.value.copy(SIM.positions[id])
  }
}

function OrbitLine({ body }: { body: Body }) {
  const ref = useRef<THREE.LineLoop>(null)
  const geo = useMemo(() => {
    const pts = new Float32Array(ORBIT_SEGMENTS * 3)
    for (let i = 0; i < ORBIT_SEGMENTS; i++) {
      const a = (i / ORBIT_SEGMENTS) * Math.PI * 2
      pts.set([Math.cos(a), 0, Math.sin(a)], i * 3)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pts, 3))
    return g
  }, [])
  const mat = useMemo(orbitMaterial, [])
  const highlight = useOrbitHighlight(body.id, mat, 0.14)
  useFrame((_, dt) => {
    const l = ref.current
    if (!l) return
    l.scale.setScalar(orbitRadius(body, SIM.mix))
    highlight(dt)
    const r = SIM.radii[body.id]
    mat.uniforms.uGap.value = r * (body.rings ? body.rings.outer * 1.08 : 1.35)
  })
  return (
    <lineLoop ref={ref} geometry={geo} material={mat} rotation-x={THREE.MathUtils.degToRad(body.inclinationDeg)} />
  )
}

/** Orbit elips komet atau asteroid, dihitung ulang saat skala berubah. */
function SmallOrbitLine({ b }: { b: SmallBody }) {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ORBIT_SEGMENTS * 3), 3))
    return g
  }, [])
  const mat = useMemo(orbitMaterial, [])
  const highlight = useOrbitHighlight(b.id, mat, b.type === 'komet' ? 0.1 : 0.07)
  const lastMix = useRef(-1)
  const ref = useRef<THREE.LineLoop>(null)
  const au = useMemo(() => new THREE.Vector3(), [])
  const out = useMemo(() => new THREE.Vector3(), [])
  useFrame((_, dt) => {
    const s = useApp.getState()
    const show = s.focus === b.id || (b.type === 'komet' ? s.showComets : s.showBelt)
    if (ref.current) ref.current.visible = show
    if (!show) return
    if (lastMix.current !== SIM.mix) {
      lastMix.current = SIM.mix
      const arr = geo.attributes.position.array as Float32Array
      for (let i = 0; i < ORBIT_SEGMENTS; i++) {
        // Titik dibagi rata menurut anomali eksentrik, sehingga lebih rapat di dekat
        // perihelion dan lengkungan tajam orbit komet tetap mulus.
        const E = (i / ORBIT_SEGMENTS) * Math.PI * 2
        const M = E - b.e * Math.sin(E)
        positionFromMeanAnomaly(b, M, au)
        displayFromAU(au, SIM.mix, out)
        arr.set([out.x, out.y, out.z], i * 3)
      }
      geo.attributes.position.needsUpdate = true
      geo.computeBoundingSphere()
    }
    highlight(dt)
    mat.uniforms.uGap.value = SIM.radii[b.id] * 2.5
  })
  return <lineLoop ref={ref} geometry={geo} material={mat} />
}

export function OrbitLines() {
  const show = useApp((s) => s.showOrbits)
  return (
    <group visible={show}>
      {BODIES.filter((b) => b.distanceAU > 0).map((b) => (
        <OrbitLine key={b.id} body={b} />
      ))}
      {SMALL_BODIES.map((b) => (
        <SmallOrbitLine key={b.id} b={b} />
      ))}
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Nebula dan Bimasakti samar di langit latar. Sangat redup supaya      */
/* tidak mewarnai planet, dan tidak ikut bloom.                         */
/* ------------------------------------------------------------------ */
export function SkyNebula() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main(){
            vDir = normalize(position);
            gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);
          }`,
        fragmentShader: /* glsl */ `
          #define OCT 4
          varying vec3 vDir;
          ${NOISE}
          void main(){
            vec3 d = normalize(vDir);
            // Bidang Bimasakti dimiringkan terhadap ekliptika.
            vec3 axis = normalize(vec3(0.0, 0.87, 0.49));
            float bx = dot(d, axis)*4.2;
            float band = exp(-bx*bx);
            float n = fbm(d*3.0);
            float n2 = fbm(d*7.0 + 3.0);
            float milky = band * (0.55 + 0.45*n) * 0.05;
            float dust = band * smoothstep(0.1, 0.5, n2) * 0.035;
            vec3 col = vec3(0.78,0.80,0.95)*milky;
            col = max(col - dust, 0.0);
            float neb = smoothstep(0.25, 0.75, fbm(d*1.6 + 7.0));
            col += mix(vec3(0.25,0.10,0.32), vec3(0.08,0.16,0.32), n) * neb * 0.035;
            gl_FragColor = vec4(col, 1.0);
          }`,
        side: THREE.BackSide,
        depthWrite: false,
        toneMapped: false,
      }),
    [],
  )
  const ref = useRef<THREE.Mesh>(null)
  useFrame((state) => ref.current?.position.copy(state.camera.position))
  return (
    <mesh ref={ref} material={mat} renderOrder={-2} frustumCulled={false}>
      <sphereGeometry args={[20000, 48, 32]} />
    </mesh>
  )
}
