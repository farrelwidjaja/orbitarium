import { useMemo } from 'react'
import * as THREE from 'three'
import type { Body } from '../data/types'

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
          varying vec2 vL; varying vec3 vW; varying vec3 vCenter; varying float vR;
          void main(){
            vL = position.xy;
            vec4 w = modelMatrix*vec4(position,1.0);
            vW = w.xyz;
            vCenter = (modelMatrix*vec4(0.0,0.0,0.0,1.0)).xyz;
            vR = length(modelMatrix[0].xyz);
            gl_Position = projectionMatrix*viewMatrix*w;
          }`,
        fragmentShader: /* glsl */ `
          uniform float uInner; uniform float uOuter; uniform vec3 uColor; uniform float uOpacity; uniform int uStyle;
          varying vec2 vL; varying vec3 vW; varying vec3 vCenter; varying float vR;
          float hash(float n){ return fract(sin(n)*43758.5453); }
          float bandNoise(float x){
            float i=floor(x); float f=fract(x);
            return mix(hash(i),hash(i+1.0),f*f*(3.0-2.0*f));
          }
          void main(){
            float r = length(vL);
            float t = (r-uInner)/(uOuter-uInner);
            if(t<0.0||t>1.0) discard;
            float d;
            if(uStyle==0){
              // C (redup), B (terang), celah Cassini, A (sedang), celah Encke.
              float c = smoothstep(0.0,0.05,t)*0.28;
              float b = smoothstep(0.27,0.31,t)*(1.0-smoothstep(0.68,0.69,t));
              float a = smoothstep(0.765,0.78,t)*(1.0-smoothstep(0.985,1.0,t));
              float encke = 1.0-(smoothstep(0.935,0.94,t)*(1.0-smoothstep(0.946,0.951,t)));
              d = max(c*(t<0.29?1.0:0.0), 0.0) + b*0.95 + a*0.62*encke;
              d *= 0.72 + 0.28*bandNoise(t*90.0) + 0.12*(bandNoise(t*260.0)-0.5);
            } else {
              // Uranus: beberapa cincin sempit yang gelap.
              float k = fract(t*6.5);
              d = smoothstep(0.42,0.5,k)*(1.0-smoothstep(0.5,0.58,k));
              d += smoothstep(0.9,0.93,t)*(1.0-smoothstep(0.96,0.99,t))*1.4;
              d *= 0.7;
            }
            // Bayangan planet: apakah garis ke Matahari (titik asal) terhalang planet?
            vec3 toSun = normalize(-vW);
            vec3 oc = vCenter - vW;
            float tc = dot(oc, toSun);
            float shadow = 1.0;
            if(tc>0.0){
              float dist2 = dot(oc,oc) - tc*tc;
              shadow = smoothstep(vR*vR*0.92, vR*vR*1.05, dist2);
              shadow = mix(0.12, 1.0, shadow);
            }
            float alpha = clamp(d*uOpacity, 0.0, 1.0);
            vec3 col = uColor*(0.65+0.5*d)*shadow;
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
