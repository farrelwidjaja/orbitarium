import { useThree, type ThreeEvent } from '@react-three/fiber'
import { useMemo, type RefObject } from 'react'
import * as THREE from 'three'
import type { BodyId } from '../data/types'
import { useApp } from '../state/store'

const _p = new THREE.Vector3()
/** Ukuran minimum area klik di layar, supaya planet kecil tetap mudah disentuh. */
const MIN_HIT_PX = 22

/**
 * Penanganan hover dan klik untuk satu benda, plus ukuran bola klik tak terlihat
 * yang tidak pernah lebih kecil dari MIN_HIT_PX di layar.
 */
export function useBodyPointer(id: BodyId, hitRef: RefObject<THREE.Object3D | null>) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const size = useThree((s) => s.size)

  return useMemo(() => {
    const handlers = {
      onPointerOver: (e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation()
        useApp.getState().setHover(id)
        document.body.style.cursor = 'pointer'
      },
      onPointerOut: () => {
        if (useApp.getState().hover === id) useApp.getState().setHover(null)
        document.body.style.cursor = ''
      },
      onClick: (e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation()
        if (e.delta > 6) return // itu seretan, bukan klik
        useApp.getState().focusOn(id)
      },
    }
    /** Mengembalikan skala bola klik relatif terhadap jari-jari benda. */
    const hitScale = (radius: number) => {
      const obj = hitRef.current
      if (!obj) return 1.15
      obj.getWorldPosition(_p)
      const dist = _p.distanceTo(camera.position)
      const worldPerPx = (2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / size.height
      const want = Math.max(radius * 1.15, MIN_HIT_PX * worldPerPx)
      return want / radius
    }
    return { handlers, hitScale }
  }, [id, hitRef, camera, size.height])
}
