'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { along, findPath, pathLength, type Cast } from '../../lib/tour/path';
import { EYE, type Stop } from '../../lib/tour/stops';

/** A floating name, drawn on a canvas so it also shows inside a headset. */
function label(text: string) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 200;
  const x = c.getContext('2d')!;
  x.font = '700 80px Arial, sans-serif';
  const w = Math.min(1000, x.measureText(text).width + 110);
  x.fillStyle = 'rgba(20,20,20,0.82)';
  x.beginPath();
  x.roundRect((1024 - w) / 2, 24, w, 152, 76);
  x.fill();
  x.fillStyle = '#fff';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(text, 512, 102, 920);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const DOT = 0.45;
const MAX = 90;
const BLUE = new THREE.Color('#4A80F5');

/**
 * "Follow me": glowing steps on the floor from where the visitor stands to the
 * next room, a beacon with the room's name over it, and a call when they get
 * there. Works the same on a screen and inside a headset (it reads the camera,
 * whatever moves it).
 */
export function GuidePath({ object, target, onArrive }: { object: THREE.Object3D; target: Stop; onArrive?: (id: string) => void }) {
  const camera = useThree((s) => s.camera);
  const ray = useMemo(() => { const r = new THREE.Raycaster(); (r as { firstHitOnly?: boolean }).firstHitOnly = true; return r; }, []);
  const cast = useMemo<Cast>(() => (from, dir, far) => { ray.set(from, dir); ray.near = 0; ray.far = far; return ray.intersectObject(object, true)[0] ?? null; }, [ray, object]);
  const dots = useRef<THREE.InstancedMesh>(null);
  const beacon = useRef<THREE.Group>(null);
  const [path, setPath] = useState<THREE.Vector3[] | null>(null);
  const last = useRef({ at: new THREE.Vector3(1e9, 0, 0), t: 0, arrived: '' });
  const tex = useMemo(() => label(target.label), [target.label]);
  useEffect(() => () => tex.dispose(), [tex]);
  useEffect(() => { last.current.at.set(1e9, 0, 0); last.current.arrived = ''; setPath(null); }, [target.id]);

  const m = useMemo(() => ({ o: new THREE.Object3D(), eye: new THREE.Vector3(), down: new THREE.Vector3(0, -1, 0) }), []);
  const goal = useMemo(() => new THREE.Vector3(...target.pos), [target.pos]);

  useFrame(({ clock }) => {
    camera.getWorldPosition(m.eye);
    const under = cast(m.eye.clone(), m.down, 3.2);
    const floor = under ? under.point.y : m.eye.y - EYE;
    const stand = new THREE.Vector3(m.eye.x, floor + EYE, m.eye.z);
    const t = clock.elapsedTime;

    // Arrived: close enough on the same floor.
    if (Math.hypot(stand.x - goal.x, stand.z - goal.z) < 1.0 && Math.abs(stand.y - goal.y) < 0.7 && last.current.arrived !== target.id) {
      last.current.arrived = target.id;
      onArrive?.(target.id);
    }
    // A fresh way from here when they have moved, at most once a second.
    if (stand.distanceTo(last.current.at) > 0.6 && t - last.current.t > 1) {
      last.current.at.copy(stand);
      last.current.t = t;
      setPath(findPath(cast, stand, goal, { margin: 4, maxCells: 16000 }));
    }

    const b = beacon.current;
    if (b) {
      b.position.set(goal.x, goal.y - EYE + 1.25 + Math.sin(t * 2) * 0.06, goal.z);
      b.rotation.y = t * 0.8;
    }
    const d = dots.current;
    if (!d) return;
    const total = path ? pathLength(path) : 0;
    let n = 0;
    for (let s = 0.7; path && s < total - 0.3 && n < MAX; s += DOT) {
      const p = along(path, s);
      // A pulse runs along the steps towards the room.
      const k = 0.55 + 0.45 * Math.max(0, Math.sin(t * 4 - s * 1.6));
      m.o.position.set(p.x, p.y - EYE + 0.03, p.z);
      m.o.rotation.set(-Math.PI / 2, 0, 0);
      m.o.scale.setScalar(k);
      m.o.updateMatrix();
      d.setMatrixAt(n, m.o.matrix);
      n += 1;
    }
    d.count = n;
    d.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <instancedMesh ref={dots} args={[undefined, undefined, MAX]} frustumCulled={false} renderOrder={8}>
        <circleGeometry args={[0.085, 20]} />
        <meshBasicMaterial color={BLUE} transparent opacity={0.9} depthWrite={false} />
      </instancedMesh>
      <group ref={beacon}>
        <mesh renderOrder={9}><torusGeometry args={[0.16, 0.025, 10, 40]} /><meshBasicMaterial color={BLUE} transparent opacity={0.95} depthWrite={false} /></mesh>
        <mesh renderOrder={9}><sphereGeometry args={[0.07, 20, 14]} /><meshBasicMaterial color="#ffffff" /></mesh>
      </group>
      <sprite position={[goal.x, goal.y - EYE + 1.75, goal.z]} scale={[1.3, 0.254, 1]} renderOrder={10}>
        <spriteMaterial map={tex} transparent depthTest={false} />
      </sprite>
    </>
  );
}
