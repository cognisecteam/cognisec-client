import { Canvas } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import type { ReactNode } from 'react';
import * as THREE from 'three';

function AccountModule({ position, tone }: { position: [number, number, number]; tone: 'ai' | 'defi' }) {
  const shell = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-1.05, -0.58);
    shape.lineTo(0.88, -0.58);
    shape.lineTo(1.08, -0.38);
    shape.lineTo(1.08, 0.42);
    shape.lineTo(0.88, 0.62);
    shape.lineTo(-0.88, 0.62);
    shape.lineTo(-1.08, 0.42);
    shape.lineTo(-1.08, -0.38);
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, {
      depth: 0.48,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.055,
      bevelThickness: 0.06,
      curveSegments: 4,
    });
  }, []);
  const face = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.88, -0.42);
    shape.lineTo(0.79, -0.42);
    shape.lineTo(0.91, -0.3);
    shape.lineTo(0.91, 0.28);
    shape.lineTo(0.78, 0.41);
    shape.lineTo(-0.78, 0.41);
    shape.lineTo(-0.91, 0.28);
    shape.lineTo(-0.91, -0.3);
    shape.closePath();
    return new THREE.ShapeGeometry(shape);
  }, []);
  useEffect(() => () => {
    shell.dispose();
    face.dispose();
  }, [shell, face]);

  return (
    <group position={position} rotation={[0.04, tone === 'ai' ? 0.13 : -0.13, tone === 'ai' ? -0.025 : 0.025]}>
      <mesh geometry={shell} position={[0, 0, -0.24]} castShadow receiveShadow>
        <meshStandardMaterial color="#26292b" metalness={0.78} roughness={0.3} />
      </mesh>
      <mesh geometry={face} position={[0, 0, 0.255]} castShadow>
        <meshStandardMaterial color="#17191b" metalness={0.54} roughness={0.38} />
      </mesh>
      <mesh position={[0, 0.49, 0.28]}>
        <boxGeometry args={[1.74, 0.012, 0.018]} />
        <meshStandardMaterial color="#c1c3c4" metalness={0.78} roughness={0.26} />
      </mesh>
      <mesh position={[0, -0.48, 0.29]}>
        <boxGeometry args={[1.78, 0.018, 0.024]} />
        <meshStandardMaterial color="#b69a62" metalness={0.72} roughness={0.27} />
      </mesh>
      {tone === 'ai' ? <AiMark /> : <LedgerMark />}
      {[-0.85, 0.85].map((x) => [-0.38, 0.38].map((y) => (
        <mesh key={`${x}-${y}`} position={[x, y, 0.29]}>
          <cylinderGeometry args={[0.027, 0.027, 0.012, 12]} />
          <meshStandardMaterial color="#c1c3c4" metalness={0.8} roughness={0.24} />
        </mesh>
      )))}
    </group>
  );
}

function AiMark() {
  return <group position={[0, 0, 0.31]}>
    <mesh><torusGeometry args={[0.17, 0.012, 8, 36]} /><meshStandardMaterial color="#d0d1d1" metalness={0.65} roughness={0.3} /></mesh>
    {[[-0.07, 0.07], [0.07, 0.07], [-0.07, -0.07], [0.07, -0.07]].map(([x, y], index) => (
      <mesh key={`${x}-${y}`} position={[x, y, 0.015]}>
        <sphereGeometry args={[0.025, 12, 10]} />
        <meshStandardMaterial color={index === 0 ? '#b69a62' : '#d2d3d3'} metalness={0.6} roughness={0.28} />
      </mesh>
    ))}
    <mesh position={[0, 0, 0.018]}><sphereGeometry args={[0.04, 14, 12]} /><meshStandardMaterial color="#dedfdf" metalness={0.62} roughness={0.26} /></mesh>
  </group>;
}

function LedgerMark() {
  return <group position={[0, 0, 0.31]}>
    {[-0.13, 0, 0.13].map((y, index) => <mesh key={y} position={[0, y, 0]}>
      <boxGeometry args={[0.38 - Math.abs(y) * 0.25, 0.035, 0.018]} />
      <meshStandardMaterial color={index === 1 ? '#b69a62' : '#d1d2d2'} metalness={0.64} roughness={0.3} />
    </mesh>)}
  </group>;
}

function Connection() {
  return <group>
    <mesh position={[0, -0.82, -0.03]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.012, 0.012, 1.9, 10]} />
      <meshStandardMaterial color="#a38b5f" metalness={0.7} roughness={0.34} />
    </mesh>
    <mesh position={[0, -0.82, -0.03]}>
      <octahedronGeometry args={[0.12, 0]} />
      <meshStandardMaterial color="#252729" metalness={0.76} roughness={0.28} />
    </mesh>
  </group>;
}

export function BunkerScene() {
  return <Canvas
    dpr={[1, 1.25]}
    camera={{ position: [0, 0.45, 8.3], fov: 37 }}
    gl={{ alpha: true, antialias: true, powerPreference: 'low-power', failIfMajorPerformanceCaveat: false }}
    shadows
    aria-label="Three-dimensional illustration of separate AI and DeFi smart-account modules"
  >
    <ambientLight intensity={1.05} />
    <directionalLight position={[-3, 4, 6]} intensity={2.4} color="#e1e2e2" castShadow />
    <directionalLight position={[4, -1, 3]} intensity={1.1} color="#b69a62" />
    <pointLight position={[0, 2, -2]} intensity={1.4} color="#b5b8b9" />
    <group position={[0, 0.1, 0]}>
      <Connection />
      <AccountModule position={[-1.75, 0, 0]} tone="ai" />
      <AccountModule position={[1.75, 0, 0]} tone="defi" />
    </group>
  </Canvas>;
}
