import { useMemo } from 'react'
import * as THREE from 'three'
import type { Body } from '../data/types'
import { RING_DENSITY } from './glsl'

/**
 * Cincin dengan pita-pita prosedural, celah Cassini, dan bayangan planet.
 * Kerapatan pita Saturnus mengikuti urutan cincin C, B, celah Cassini, A, dan celah Encke.
 */
export function Rings({ body }: { body: Body }) {
  const ring = body.rings!
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uInner: { value: ring.inner },
          uOuter: { value: ring.outer },
          uColor: { value: new THREE.Color(ring.color) },
          uOpacity: { value: ring.opacity },
          uStyle: { value: ring.style === 'saturn' ? 0 : 1 },
        },
        vertexShader: /* glsl */ `
          varying vec2 vL; varying vec3 vW; varying vec3 vCenter; varying float vR; varying vec3 vNw;
          void main(){
            vL = position.xy;
            vNw = normalize(mat3(modelMatrix)*vec3(0.0,0.0,1.0));
            vec4 w = modelMatrix*vec4(position,1.0);
            vW = w.xyz;
            vCenter = (modelMatrix*vec4(0.0,0.0,0.0,1.0)).xyz;
            vR = length(modelMatrix[0].xyz);
            gl_Position = projectionMatrix*viewMatrix*w;
          }`,
        fragmentShader: /* glsl */ `
          uniform float uInner; uniform float uOuter; uniform vec3 uColor; uniform float uOpacity; uniform int uStyle;
          varying vec2 vL; varying vec3 vW; varying vec3 vCenter; varying float vR; varying vec3 vNw;
          ${RING_DENSITY}
          void main(){
            float r = length(vL);
            float t = (r-uInner)/(uOuter-uInner);
            if(t<0.0||t>1.0) discard;
            float d;
            if(uStyle==0){
              // C (redup), B (terang), celah Cassini, A (sedang), celah Encke.
              d = saturnRingDensity(t);
            } else {
              // Uranus dan Neptunus: beberapa cincin sempit yang gelap dan samar.
              float k = fract(t*6.5);
              d = smoothstep(0.42,0.5,k)*(1.0-smoothstep(0.5,0.58,k));
              d += smoothstep(0.9,0.93,t)*(1.0-smoothstep(0.96,0.99,t))*1.4;
              d *= 0.7;
            }
            // Dilihat dari sisi yang tidak disinari: cincin padat jadi gelap, cincin tipis berpendar.
            vec3 toSun = normalize(-vW);
            vec3 toCam = normalize(cameraPosition - vW);
            float lit = sign(dot(vNw,toSun))*sign(dot(vNw,toCam));
            float back = lit < 0.0 ? 1.0 : 0.0;
            float sunAngle = abs(dot(vNw,toSun));
            // Bayangan planet: apakah garis ke Matahari (titik asal) terhalang planet?
            vec3 oc = vCenter - vW;
            float tc = dot(oc, toSun);
            float shadow = 1.0;
            if(tc>0.0){
              float dist2 = dot(oc,oc) - tc*tc;
              shadow = smoothstep(vR*vR*0.92, vR*vR*1.05, dist2);
              shadow = mix(0.12, 1.0, shadow);
            }
            float alpha = clamp(d*uOpacity, 0.0, 1.0);
            vec3 col = uColor*(0.65+0.5*d)*shadow*(0.55+0.45*smoothstep(0.0,0.35,sunAngle));
            col *= mix(1.0, mix(0.9, 0.28, d), back);
            gl_FragColor = vec4(col, alpha);
            #include <colorspace_fragment>
          }`,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    [ring],
  )
  return (
    <mesh material={material} rotation-x={-Math.PI / 2} renderOrder={2}>
      <ringGeometry args={[ring.inner, ring.outer, 192, 1]} />
    </mesh>
  )
}
