'use client';

import { useEffect, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { ModelStatus } from '../tour/TourFrame';
import { canDraw3D, place, useModel, type Placed } from '../../lib/tour/model';

function Building({ model }: { model: Placed }) {
  // Whatever size it was exported at, it is shown the same size here.
  const k = 4 / model.radius;
  return (
    <group scale={k} position={[0, (-model.size.y / 2) * k, 0]}>
      <primitive object={model.object} />
    </group>
  );
}

/**
 * One model on a canvas: drag to turn, wheel or pinch to zoom, right-drag to
 * move. Lighting is made on the spot, not downloaded. `interactive` false leaves
 * touches to the page, so a phone can scroll past.
 */
export default function ModelCanvas({ url, interactive = true }: { url: string; interactive?: boolean }) {
  const [touched, setTouched] = useState(false);
  const [able, setAble] = useState(true);
  const [lost, setLost] = useState(0);
  useEffect(() => setAble(canDraw3D()), []);
  const state = useModel(able ? url : null);
  const model = useMemo(() => (state.scene ? place(state.scene) : null), [state.scene]);

  if (!able) return <p className="flex h-full items-center justify-center px-6 text-center text-[15px] text-white/80">This browser can’t show 3D. Try Chrome or Safari.</p>;
  return (
    <div className="absolute inset-0">
      {model && (
        <Canvas
          key={lost}
          dpr={[1, 1.75]}
          camera={{ position: [5.2, model.interior ? 5.4 : 3, 6.6], fov: 40, near: 0.05, far: 200 }}
          // Transparent: the model sits straight on the page, no card behind it.
          gl={{ antialias: true, alpha: true }}
          onCreated={({ gl }) => gl.domElement.addEventListener('webglcontextlost', (e) => { if (!gl.domElement.isConnected) return; e.preventDefault(); setTimeout(() => setLost((n) => n + 1), 400); })}
          onPointerDown={() => setTouched(true)}
          style={{ touchAction: interactive ? 'none' : 'pan-y' }}
        >
          <hemisphereLight args={['#ffffff', '#30343f', 0.7]} />
          <directionalLight position={[8, 12, 6]} intensity={1.6} />
          <Environment resolution={256}>
            <Lightformer intensity={2} position={[0, 6, -6]} scale={[12, 4, 1]} />
            <Lightformer intensity={1.2} position={[-6, 3, 4]} scale={[6, 6, 1]} />
            <Lightformer intensity={1.2} position={[6, 3, 4]} scale={[6, 6, 1]} />
          </Environment>
          <OrbitControls makeDefault enabled={interactive} enableDamping dampingFactor={0.08} autoRotate={!touched} autoRotateSpeed={0.4} minDistance={0.6} maxDistance={16} maxPolarAngle={1.55} />
          <Building model={model} />
        </Canvas>
      )}
      <ModelStatus state={state} name="the 3D model" compact />
    </div>
  );
}
