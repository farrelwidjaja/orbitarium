import * as THREE from 'three'
import { SIM } from '../state/sim'
import type { ResolvedQuality } from '../state/store'
import { CRATERS, FLOW, NOISE, RING_DENSITY, SURFACES } from './glsl'

const OCTAVES: Record<ResolvedQuality, number> = { rendah: 3, sedang: 4, tinggi: 5, ultra: 6 }

const cache = new Map<string, THREE.MeshStandardMaterial>()

/**
 * Jaring pengaman: kalau GPU menolak salah satu shader buatan sendiri, aplikasi
 * beralih ke material standar berwarna polos, supaya planet tetap tampil.
 */
export const SAFE = { on: false }

/** Kemiringan permukaan dari peta tinggi prosedural, cara yang sama dengan bump map Three.js. */
const PERTURB = /* glsl */ `
float hgt = 0.0;
vec3 perturbH(vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDir){
  vec3 vSigmaX = normalize(dFdx(surf_pos));
  vec3 vSigmaY = normalize(dFdy(surf_pos));
  vec3 R1 = cross(vSigmaY, surf_norm);
  vec3 R2 = cross(surf_norm, vSigmaX);
  float fDet = dot(vSigmaX, R1) * faceDir;
  vec3 vGrad = sign(fDet) * (dHdxy.x * R1 + dHdxy.y * R2);
  return normalize(abs(fDet) * surf_norm - vGrad);
}
`

export interface SurfaceOptions {
  /** Bayangan cincin di permukaan planet (Saturnus). */
  ringShadow?: { inner: number; outer: number }
  /** Kekuatan relief kawah. */
  bump?: number
}

/**
 * Material standar Three.js (jadi tetap diterangi Matahari dengan benar) yang
 * warnanya dihitung prosedural di shader dari posisi titik pada bola.
 * Kawah dan relief memakai peta tinggi prosedural yang memiringkan normal.
 */
export function surfaceMaterial(kind: string, quality: ResolvedQuality, fallback: string, opts: SurfaceOptions = {}) {
  const tinted = kind === 'rocky' || kind === 'icy' || kind === 'comet'
  const key = `${SAFE.on ? 'aman:' : ''}${kind}:${quality}${tinted ? `:${fallback}` : ''}${opts.ringShadow ? ':ring' : ''}`
  const hit = cache.get(key)
  if (hit) return hit
  const src = SAFE.on ? undefined : SURFACES[kind]
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(fallback),
    roughness: 0.9,
    metalness: 0,
    transparent: kind === 'clouds',
    depthWrite: kind !== 'clouds',
  })
  if (src) {
    const hasHeight = src.includes('float height(')
    const isClouds = kind === 'clouds'
    const bump = (opts.bump ?? 1) * (quality === 'rendah' ? 0.6 : 1)
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = SIM.shaderTime
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vObjPos;\nvarying vec3 vSunObj;')
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvObjPos = position;\nvSunObj = (inverse(modelMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz;',
        )
      const ring = opts.ringShadow
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
#define OCT ${OCTAVES[quality]}
${hasHeight ? '#define HAS_HEIGHT' : ''}
${ring ? `#define RING_SHADOW\n#define RING_IN ${ring.inner.toFixed(3)}\n#define RING_OUT ${ring.outer.toFixed(3)}` : ''}
uniform float uTime;
varying vec3 vObjPos;
varying vec3 vSunObj;
float surfRough = 0.9;
${NOISE}
${CRATERS}
${FLOW}
${RING_DENSITY}
${PERTURB}
${hasHeight ? '' : 'float height(vec3 p){ return 0.0; }'}
${src}`,
        )
        .replace(
          '#include <map_fragment>',
          `{ vec3 sp = normalize(vObjPos);
#ifdef HAS_HEIGHT
  hgt = height(sp);
#endif
  diffuseColor.rgb = surface(sp, surfRough);${isClouds ? ' diffuseColor.a = cloudAlpha(sp);' : ''}
#ifdef RING_SHADOW
  vec3 sd = normalize(vSunObj - vObjPos);
  if (abs(sd.y) > 1e-4) {
    float tt = -vObjPos.y / sd.y;
    if (tt > 0.0) {
      float rr = length(vObjPos.xz + sd.xz * tt);
      diffuseColor.rgb *= 1.0 - 0.78 * saturnRingDensity((rr - RING_IN) / (RING_OUT - RING_IN));
    }
  }
#endif
}`,
        )
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = surfRough;')
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
#ifdef HAS_HEIGHT
{
  float fw = length(fwidth(vObjPos));
  float k = ${bump.toFixed(2)} * (1.0 - smoothstep(0.03, 0.12, fw));
  normal = perturbH(-vViewPosition, normal, vec2(dFdx(hgt), dFdy(hgt)) * k, faceDirection);
}
#endif`,
        )
    }
    mat.customProgramCacheKey = () => key
  }
  cache.set(key, mat)
  return mat
}

/* ------------------------------------------------------------------ */
/* Bumi dengan citra NASA: siang, lampu kota malam, dan laut berkilau. */
/* ------------------------------------------------------------------ */
export interface EarthMaps {
  day: THREE.Texture
  night: THREE.Texture
  water: THREE.Texture
  topo: THREE.Texture
}

export function earthMaterial(maps: EarthMaps) {
  const mat = new THREE.MeshStandardMaterial({
    map: maps.day,
    bumpMap: maps.topo,
    bumpScale: 2.2,
    roughness: 0.85,
    metalness: 0,
  })
  if (SAFE.on) return mat
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uNight = { value: maps.night }
    shader.uniforms.uWater = { value: maps.water }
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uNight;\nuniform sampler2D uWater;')
      .replace(
        '#include <roughnessmap_fragment>',
        // Laut lebih licin sehingga memantulkan kilau Matahari, daratan lebih kasar.
        'float waterMask = texture2D(uWater, vMapUv).r;\nfloat roughnessFactor = mix(0.92, 0.38, waterMask);',
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
{
  // Lampu kota hanya di sisi malam: arah ke Matahari (titik asal dunia) di ruang kamera.
  vec3 sunView = (viewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  vec3 L = normalize(sunView + vViewPosition);
  float night = smoothstep(0.08, -0.2, dot(normalize(normal), L));
  vec3 lights = texture2D(uNight, vMapUv).rgb;
  lights = pow(lights, vec3(1.4)) * vec3(1.0, 0.82, 0.55);
  totalEmissiveRadiance += lights * night * 1.7;
}`,
      )
  }
  mat.customProgramCacheKey = () => 'earth-textured'
  return mat
}

/** Pendar atmosfer tipis di tepi planet. Sisi malam tetap punya garis tepi samar agar siluetnya terbaca. */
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
        float a = fres * (day + 0.12) * uStrength;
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
