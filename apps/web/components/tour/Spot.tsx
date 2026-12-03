'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';

/**
 * Something to press at a point in the scene.
 *
 * Html alone can leave a label for something behind you stuck on the screen,
 * because it only looks again when the label moves. This checks every frame.
 */
export function Spot({ at, z = 10, children }: { at: THREE.Vector3 | [number, number, number]; z?: number; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const point = useMemo(() => (Array.isArray(at) ? new THREE.Vector3(...at) : at), [at]);
  const v = useMemo(() => ({ way: new THREE.Vector3(), ahead: new THREE.Vector3() }), []);
  useFrame(({ camera }) => {
    if (!box.current) return;
    const front = v.way.copy(point).sub(camera.position).dot(camera.getWorldDirection(v.ahead)) > 0.05;
    const show = front ? '' : 'none';
    if (box.current.style.display !== show) box.current.style.display = show;
  });
  return <Html position={point} center zIndexRange={[z, 0]}><div ref={box}>{children}</div></Html>;
}
