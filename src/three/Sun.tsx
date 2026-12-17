import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { SIM } from '../state/sim'
import { useApp } from '../state/store'
import { NOISE } from './glsl'
import { useBodyPointer } from './useBodyPointer'

function radialTexture(stops: [number, string][]) {
  const size = 256
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')!
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  stops.forEach(([o, col]) => grd.addColorStop(o, col))
  g.fillStyle = grd
  g.fillRect(0, 0, size, size)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

export function Sun() {
  const group = useRef<THREE.Group>(null)
  const surface = useRef<THREE.Mesh>(null)
  const corona = useRef<THREE.Mesh>(null)
  const hit = useRef<THREE.Mesh>(null)
  const glowMat = useRef<THREE.SpriteMaterial>(null)
  const hazeMat = useRef<THREE.SpriteMaterial>(null)
  const pointer = useBodyPointer('matahari', hit)

  const surfaceMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uHover: { value: 0 } },
        vertexShader: /* glsl */ `
          varying vec3 vP; varying vec3 vN; varying vec3 vW;
          void main(){
            vP = position;
            vec4 w = modelMatrix*vec4(position,1.0);
            vW = w.xyz;
            vN = normalize(mat3(modelMatrix)*normal);
            gl_Position = projectionMatrix*viewMatrix*w;
          }`,
        fragmentShader: /* glsl */ `
          #define OCT 4
          uniform float uTime; uniform float uHover;
          varying vec3 vP; varying vec3 vN; varying vec3 vW;
          ${NOISE}
          void main(){
            vec3 p = normalize(vP);
            float t = uTime*0.05;
            vec3 q = p*3.0 + vec3(t, -t*0.7, t*0.4);
            float n = fbm(q + 0.6*vec3(fbm(q+t), fbm(q+4.1-t), 0.0));
            float g = 1.0-abs(snoise(p*22.0 + t*3.0));
            float heat = clamp(0.55 + 0.45*n + 0.12*pow(g,4.0), 0.0, 1.2);
            vec3 deep = vec3(1.0, 0.32, 0.03);
            vec3 mid = vec3(1.0, 0.58, 0.12);
            vec3 hot = vec3(1.0, 0.92, 0.62);
            vec3 col = mix(deep, mid, smoothstep(0.2,0.65,heat));
            col = mix(col, hot, smoothstep(0.7,1.05,heat));
            vec3 V = normalize(cameraPosition - vW);
            float mu = max(dot(normalize(vN), V), 0.0);
            col *= 0.55 + 0.45*pow(mu, 0.45); // penggelapan tepi
            gl_FragColor = vec4(col*(2.1 + uHover*0.4), 1.0);
          }`,
        toneMapped: false,
      }),
    [],
  )

  const coronaMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 } },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
        fragmentShader: /* glsl */ `
          #define OCT 3
          uniform float uTime; varying vec2 vUv;
          ${NOISE}
          void main(){
            vec2 c = vUv - 0.5;
            float r = length(c)*2.0;
            float a = atan(c.y, c.x);
            float rays = fbm(vec3(cos(a)*2.2, sin(a)*2.2, uTime*0.04)) * 0.5 + 0.5;
            rays = pow(rays, 2.2);
            float fall = smoothstep(1.0, 0.24, r) * smoothstep(0.18, 0.3, r);
            float glow = rays * fall * 0.75;
            vec3 col = mix(vec3(1.0,0.45,0.1), vec3(1.0,0.75,0.4), rays);
            gl_FragColor = vec4(col*glow, glow);
          }`,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    [],
  )

  const glowTex = useMemo(
    () =>
      radialTexture([
        [0, 'rgba(255,190,110,0.9)'],
        [0.18, 'rgba(255,140,50,0.55)'],
        [0.4, 'rgba(255,107,26,0.18)'],
        [1, 'rgba(255,90,20,0)'],
      ]),
    [],
  )
  const hazeTex = useMemo(
    () =>
      radialTexture([
        [0, 'rgba(255,120,40,0.28)'],
        [0.5, 'rgba(255,107,26,0.05)'],
        [1, 'rgba(255,107,26,0)'],
      ]),
    [],
  )

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    surfaceMat.uniforms.uTime.value = t
    coronaMat.uniforms.uTime.value = t
    const target = useApp.getState().hover === 'matahari' || useApp.getState().focus === 'matahari' ? 1 : 0
    const u = surfaceMat.uniforms.uHover
    u.value += (target - u.value) * Math.min(1, dt * 6)
    const r = SIM.radii.matahari
    group.current?.scale.setScalar(r)
    if (surface.current) surface.current.rotation.y += dt * 0.03
    if (corona.current) {
      corona.current.quaternion.copy(state.camera.quaternion)
    }
    // Pendar dan kabut Matahari adalah sprite besar. Saat kamera berada di dalamnya
    // (misalnya mengikuti Bumi), sprite itu akan menutupi layar dan mewarnai planet
    // jadi jingga atau merah muda. Jadi keduanya memudar saat kamera mendekat.
    const camDist = state.camera.position.length()
    const focusOther = (() => {
      const f = useApp.getState().focus
      return f !== null && f !== 'matahari'
    })()
    if (glowMat.current) glowMat.current.opacity = THREE.MathUtils.smoothstep(camDist, r * 3.8, r * 6)
    if (hazeMat.current)
      hazeMat.current.opacity = THREE.MathUtils.smoothstep(camDist, r * 7, r * 16) * (focusOther ? 0.35 : 1)
    if (hit.current) hit.current.scale.setScalar(pointer.hitScale(r))
  })

  return (
    <group ref={group}>
      <mesh ref={surface} material={surfaceMat}>
        <sphereGeometry args={[1, 64, 48]} />
      </mesh>
      <mesh ref={corona} material={coronaMat} scale={5.2}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      <sprite scale={7}>
        <spriteMaterial ref={glowMat} map={glowTex} blending={THREE.AdditiveBlending} depthWrite={false} transparent toneMapped={false} />
      </sprite>
      <sprite scale={13}>
        <spriteMaterial ref={hazeMat} map={hazeTex} blending={THREE.AdditiveBlending} depthWrite={false} transparent toneMapped={false} />
      </sprite>
      <mesh ref={hit} {...pointer.handlers}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  )
}
