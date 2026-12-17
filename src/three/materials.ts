import * as THREE from 'three'
import type { ResolvedQuality } from '../state/store'
import { NOISE, SURFACES } from './glsl'

const OCTAVES: Record<ResolvedQuality, number> = { rendah: 3, sedang: 4, tinggi: 5 }

const cache = new Map<string, THREE.MeshStandardMaterial>()

/**
 * Material standar Three.js (jadi tetap diterangi Matahari dengan benar) yang
 * warnanya dihitung prosedural di shader dari posisi titik pada bola.
 * Tanpa berkas tekstur, jadi tidak ada yang bisa gagal dimuat dan tanpa sambungan.
 */
export function surfaceMaterial(kind: string, quality: ResolvedQuality, fallback: string) {
  const key = `${kind}:${quality}`
  const hit = cache.get(key)
  if (hit) return hit
  const src = SURFACES[kind]
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(fallback),
    roughness: 0.9,
    metalness: 0,
    transparent: kind === 'clouds',
    depthWrite: kind !== 'clouds',
  })
  if (src) {
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vObjPos;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObjPos = position;')
      const isClouds = kind === 'clouds'
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>\n#define OCT ${OCTAVES[quality]}\nvarying vec3 vObjPos;\nfloat surfRough = 0.9;\n${NOISE}\n${src}`,
        )
        .replace(
          '#include <map_fragment>',
          `{ vec3 sp = normalize(vObjPos); diffuseColor.rgb = surface(sp, surfRough);${
            isClouds ? ' diffuseColor.a = cloudAlpha(sp);' : ''
          } }`,
        )
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = surfRough;')
    }
    mat.customProgramCacheKey = () => key
  }
  cache.set(key, mat)
  return mat
}

/** Pendar atmosfer tipis di tepi planet, hanya di sisi yang terkena Matahari. */
export function atmosphereMaterial(color: string, strength: number) {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uStrength: { value: strength } },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vW;
      void main(){
        vec4 w = modelMatrix * vec4(position,1.0);
        vW = w.xyz;
        vN = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uStrength;
      varying vec3 vN; varying vec3 vW;
      void main(){
        vec3 N = normalize(vN);
        vec3 V = normalize(cameraPosition - vW);
        vec3 L = normalize(-vW);
        float fres = pow(1.0 - max(dot(N,V),0.0), 2.6);
        float day = smoothstep(-0.3, 0.45, dot(N,L));
        float a = fres * day * uStrength;
        gl_FragColor = vec4(uColor * a, a);
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
}

export function disposeMaterialCache() {
  cache.forEach((m) => m.dispose())
  cache.clear()
}
