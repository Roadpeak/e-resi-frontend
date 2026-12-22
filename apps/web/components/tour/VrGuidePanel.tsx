'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';

/** Wrapped text on a canvas: what the guide just said, for reading inside a headset. */
function textTexture(text: string) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 420;
  const x = c.getContext('2d')!;
  x.fillStyle = 'rgba(255,255,255,0.96)';
  x.beginPath();
  x.roundRect(0, 0, 1024, 420, 48);
  x.fill();
  x.fillStyle = '#141414';
  x.font = '600 42px Arial, sans-serif';
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (x.measureText(t).width > 930 && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  const shown = lines.slice(0, 6);
  if (lines.length > 6) shown[5] = `${shown[5]!.replace(/\s+\S*$/, '')}…`;
  shown.forEach((l, i) => x.fillText(l, 48, 80 + i * 56));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function buttonTexture(text: string, primary: boolean) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 120;
  const x = c.getContext('2d')!;
  x.fillStyle = primary ? '#141414' : '#ffffff';
  x.beginPath();
  x.roundRect(4, 4, 504, 112, 56);
  x.fill();
  x.fillStyle = primary ? '#ffffff' : '#141414';
  x.font = '700 38px Arial, sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(text.length > 24 ? `${text.slice(0, 23)}…` : text, 256, 62, 470);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function Choice({ text, primary, position, onPick }: { text: string; primary: boolean; position: [number, number, number]; onPick: () => void }) {
  const map = useMemo(() => buttonTexture(text, primary), [text, primary]);
  useEffect(() => () => map.dispose(), [map]);
  const mesh = useRef<THREE.Mesh>(null);
  return (
    <mesh ref={mesh} position={position} onClick={(e) => { e.stopPropagation(); onPick(); }}
      onPointerOver={() => mesh.current?.scale.setScalar(1.06)} onPointerOut={() => mesh.current?.scale.setScalar(1)}>
      <planeGeometry args={[0.5, 0.117]} />
      <meshBasicMaterial map={map} transparent depthTest={false} />
    </mesh>
  );
}

/**
 * The guide inside a headset: its words on a card in front of the wearer and
 * the choices under it, picked by pointing a controller (or a hand) and
 * pulling the trigger. Placed where they are looking each time the guide
 * speaks, then left still so it is easy to point at.
 */
export function VrGuidePanel({ line, choices, onPick }: { line: string; choices: string[]; onPick: (i: number) => void }) {
  const camera = useThree((s) => s.camera);
  const group = useRef<THREE.Group>(null);
  const map = useMemo(() => textTexture(line), [line]);
  useEffect(() => () => map.dispose(), [map]);
  useEffect(() => {
    const g = group.current;
    if (!g) return;
    const eye = camera.getWorldPosition(new THREE.Vector3());
    const dir = camera.getWorldDirection(new THREE.Vector3()).setY(0);
    if (dir.lengthSq() < 1e-4) dir.set(0, 0, -1);
    dir.normalize();
    g.position.copy(eye).addScaledVector(dir, 1.3);
    g.position.y = eye.y - 0.25;
    g.lookAt(eye.x, g.position.y, eye.z);
  }, [line, camera]);
  const cols = Math.min(2, choices.length);
  return (
    <group ref={group} renderOrder={30}>
      <mesh position={[0, 0.16, 0]}>
        <planeGeometry args={[1.02, 0.42]} />
        <meshBasicMaterial map={map} transparent depthTest={false} />
      </mesh>
      {choices.slice(0, 6).map((c, i) => {
        const row = Math.floor(i / cols);
        const col = i % cols;
        const x = cols === 1 ? 0 : col === 0 ? -0.26 : 0.26;
        return <Choice key={`${c}-${i}`} text={c} primary={i === choices.length - 1 || /^Guide me$|^Yes/.test(c)} position={[x, -0.12 - row * 0.135, 0.002]} onPick={() => onPick(i)} />;
      })}
    </group>
  );
}
