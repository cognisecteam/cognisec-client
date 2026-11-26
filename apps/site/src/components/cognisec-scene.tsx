import { Canvas, useFrame } from '@react-three/fiber';
import { Component, useEffect, useMemo, useRef, useState } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import * as THREE from 'three';

type SceneProps = { motion: boolean; compact: boolean };

function Bunker({ position, rotation, mark, motion }: {
  position: [number, number, number];
  rotation: [number, number, number];
  mark: 'ai' | 'ledger';
  motion: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const elapsed = useRef(0);
  const body = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.57, -0.38);
    shape.lineTo(0.57, -0.38);
    shape.quadraticCurveTo(0.61, -0.38, 0.61, -0.34);
    shape.lineTo(0.61, 0.34);
    shape.quadraticCurveTo(0.61, 0.38, 0.57, 0.38);
    shape.lineTo(-0.57, 0.38);
    shape.quadraticCurveTo(-0.61, 0.38, -0.61, 0.34);
    shape.lineTo(-0.61, -0.34);
    shape.quadraticCurveTo(-0.61, -0.38, -0.57, -0.38);
    return new THREE.ExtrudeGeometry(shape, {
      depth: 0.31,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.025,
      bevelThickness: 0.025,
    });
  }, []);
  useEffect(() => () => body.dispose(), [body]);
  useFrame((_, delta) => {
    if (!motion || !group.current) return;
    elapsed.current += delta;
    group.current.rotation.y = rotation[1] + Math.sin(elapsed.current * 0.22 + position[0]) * 0.035;
    group.current.rotation.x = rotation[0] + Math.sin(elapsed.current * 0.18 + position[0]) * 0.012;
  });

  return (
    <group ref={group} position={position} rotation={rotation}>
      <mesh position={[0, 0, -0.155]} castShadow receiveShadow>
        <primitive object={body} attach="geometry" />
        <meshStandardMaterial color="#5a6063" metalness={0.22} roughness={0.44} />
      </mesh>
      <mesh position={[0, 0, 0.18]} castShadow>
        <boxGeometry args={[1.04, 0.58, 0.034]} />
        <meshStandardMaterial color="#454b4e" metalness={0.2} roughness={0.43} />
      </mesh>
      <mesh position={[0, 0, 0.198]}>
        <boxGeometry args={[0.98, 0.53, 0.008]} />
        <meshStandardMaterial color="#3b4144" metalness={0.16} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.29, 0.203]}>
        <boxGeometry args={[0.91, 0.006, 0.005]} />
        <meshStandardMaterial color="#c0c4c6" metalness={0.38} roughness={0.34} />
      </mesh>
      <mesh position={[0, -0.3, 0.17]}>
        <boxGeometry args={[1.05, 0.012, 0.018]} />
        <meshStandardMaterial color="#a88d5e" metalness={0.74} roughness={0.28} />
      </mesh>
      {mark === 'ai' ? <AiGlyph /> : <LedgerGlyph />}
      {[-0.52, 0.52].map((x) => [-0.28, 0.28].map((y) => (
        <mesh key={`${x}-${y}`} position={[x, y, 0.198]}>
          <cylinderGeometry args={[0.018, 0.018, 0.009, 10]} />
          <meshStandardMaterial color="#d5d8da" metalness={0.42} roughness={0.34} />
        </mesh>
      )))}
    </group>
  );
}

function AiGlyph() {
  return (
    <group position={[0, 0, 0.22]}>
      <mesh position={[0, 0, 0]}>
        <torusGeometry args={[0.105, 0.009, 6, 28]} />
        <meshStandardMaterial color="#c5c7c9" metalness={0.55} roughness={0.35} />
      </mesh>
      {[[-0.05, 0.045], [0.05, 0.045], [-0.05, -0.045], [0.05, -0.045]].map(([x, y], i) => (
        <mesh key={i} position={[x, y, 0.008]}>
          <sphereGeometry args={[0.018, 10, 8]} />
          <meshStandardMaterial color={i === 0 ? '#c6a56b' : '#d4d5d6'} metalness={0.45} roughness={0.35} />
        </mesh>
      ))}
      <mesh position={[0, 0, 0.012]}>
        <sphereGeometry args={[0.025, 12, 10]} />
        <meshStandardMaterial color="#d7d8d9" metalness={0.5} roughness={0.32} />
      </mesh>
    </group>
  );
}

function LedgerGlyph() {
  return (
    <group position={[0, 0, 0.22]}>
      {[-0.055, 0, 0.055].map((y, i) => (
        <mesh key={y} position={[0, y, i * 0.003]}>
          <boxGeometry args={[0.19 - Math.abs(y) * 0.35, 0.026, 0.012]} />
          <meshStandardMaterial color={i === 1 ? '#c6a56b' : '#c5c7c9'} metalness={0.6} roughness={0.34} />
        </mesh>
      ))}
    </group>
  );
}

function ShieldLock() {
  const shieldShape = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.43);
    shape.lineTo(0.34, 0.28);
    shape.lineTo(0.31, -0.09);
    shape.quadraticCurveTo(0.25, -0.35, 0, -0.49);
    shape.quadraticCurveTo(-0.25, -0.35, -0.31, -0.09);
    shape.lineTo(-0.34, 0.28);
    shape.closePath();
    return shape;
  }, []);
  const geom = useMemo(
    () => new THREE.ExtrudeGeometry(shieldShape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.025,
      bevelThickness: 0.025,
    }),
    [shieldShape],
  );
  useEffect(() => () => geom.dispose(), [geom]);
  return (
    <group position={[0, -0.12, 0.42]} scale={0.82}>
      <mesh geometry={geom} castShadow>
        <meshStandardMaterial color="#494e51" metalness={0.36} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0, 0.151]}>
        <shapeGeometry args={[shieldShape]} />
        <meshStandardMaterial color="#303538" metalness={0.26} roughness={0.46} />
      </mesh>
      <mesh position={[0, 0.035, 0.17]}>
        <torusGeometry args={[0.09, 0.012, 8, 24, Math.PI]} />
        <meshStandardMaterial color="#c5c7c9" metalness={0.7} roughness={0.28} />
      </mesh>
      <mesh position={[0, -0.065, 0.18]}>
        <boxGeometry args={[0.16, 0.13, 0.035]} />
        <meshStandardMaterial color="#c6a56b" metalness={0.7} roughness={0.28} />
      </mesh>
      <mesh position={[0, -0.065, 0.202]}>
        <boxGeometry args={[0.115, 0.09, 0.012]} />
        <meshStandardMaterial color="#202326" metalness={0.42} roughness={0.38} />
      </mesh>
    </group>
  );
}

function LinkPath({ compact }: { compact: boolean }) {
  const gapEnd = compact ? 0.44 : 0.81;
  const lineLength = gapEnd - 0.33 - 0.025;
  const lineX = (gapEnd + 0.33) / 2;
  return (
    <group>
      <mesh position={[-lineX, -0.2, 0.24]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.006, 0.006, lineLength, 8]} />
        <meshStandardMaterial color="#8f7952" metalness={0.58} roughness={0.42} />
      </mesh>
      <mesh position={[lineX, -0.2, 0.24]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.006, 0.006, lineLength, 8]} />
        <meshStandardMaterial color="#8f7952" metalness={0.58} roughness={0.42} />
      </mesh>
    </group>
  );
}

function StudioScene({ motion, compact }: SceneProps) {
  const bunkerOffset = compact ? 1.05 : 1.42;
  const rotation = compact ? 0.3 : 0.4;
  const scale = compact ? 1.15 : 1.18;
  return (
    <>
      <ambientLight intensity={1.7} />
      <directionalLight
        position={[-3, 4, 6]}
        intensity={3.2}
        color="#e4e2dc"
        castShadow
        shadow-mapSize-width={512}
        shadow-mapSize-height={512}
        shadow-camera-far={10}
      />
      <pointLight position={[2, 1, 3]} intensity={4.5} distance={8} color="#c6a56b" />
      <pointLight position={[-3, -1, -2]} intensity={8} distance={7} color="#d2d5d7" />
      {!compact && (
        <mesh position={[0, -1.02, -0.08]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[5.5, 2.1]} />
          <shadowMaterial color="#000000" transparent opacity={0.28} />
        </mesh>
      )}
      <group position={[0, -0.15, 0]} scale={scale}>
        <LinkPath compact={compact} />
        <Bunker position={[-bunkerOffset, -0.3, 0]} rotation={[0.035, rotation, -0.025]} mark="ai" motion={motion} />
        <Bunker position={[bunkerOffset, -0.3, 0]} rotation={[0.035, -rotation, 0.025]} mark="ledger" motion={motion} />
        <ShieldLock />
      </group>
    </>
  );
}

function FallbackArt({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <svg className="cr-fallback-art" viewBox="0 0 360 250" role="img" aria-label="AI and digital asset bunkers secured by a central lock">
        <defs>
          <linearGradient id="compactShell" x1="0" x2="1" y1="0" y2="1">
            <stop stopColor="#a0a5a7" />
            <stop offset=".42" stopColor="#707679" />
            <stop offset="1" stopColor="#494f52" />
          </linearGradient>
          <linearGradient id="compactInset" x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="#565c5f" />
            <stop offset="1" stopColor="#383e41" />
          </linearGradient>
        </defs>
        <g fill="none" stroke="#987f56" strokeWidth="1.2" opacity=".9">
          <path d="M146 128h9m50 0h9" />
        </g>
        <g stroke="#f0f1f2" strokeWidth="1.35" strokeLinejoin="round">
          <path d="M24 81 36 68h97l13 13v83l-12 12H36l-12-12Z" fill="url(#compactShell)" />
          <path d="m24 81 12-13h97l13 13H36Z" fill="#858b8e" />
          <path d="m133 81 13-13v83l-12 12V81Z" fill="#4b5154" />
          <path d="M36 81h97v83H36z" fill="url(#compactInset)" strokeOpacity=".7" />
          <path d="M42 87h85v71H42z" fill="none" stroke="#c8ccce" strokeWidth=".95" />
          <path d="M43 152h82" fill="none" stroke="#9a835b" strokeWidth="1" />
          <path d="m214 81 13-13h97l12 13v83l-12 12h-97l-13-12Z" fill="url(#compactShell)" />
          <path d="M214 81h11v83l-11 12Z" fill="#4b5154" />
          <path d="m225 81 12-13h99l-12 13Z" fill="#858b8e" />
          <path d="M225 81h99v83h-99z" fill="url(#compactInset)" strokeOpacity=".7" />
          <path d="M231 87h87v71h-87z" fill="none" stroke="#c8ccce" strokeWidth=".95" />
          <path d="m180 75 27 13-3 51c-2 25-11 40-24 49-13-9-22-24-24-49l-3-51Z" fill="url(#compactShell)" />
          <path d="m180 82 20 10-2 46c-2 20-9 33-18 41-9-8-16-21-18-41l-2-46Z" fill="#41474a" strokeOpacity=".9" />
        </g>
        <g fill="none" stroke="#d0d2d3" strokeWidth="1.2" strokeLinecap="round">
          <path d="m76 123 8-8 8 8-8 8-8-8Zm0 0-7-7m23 7 7-7m-23 7-7 7m23-7 7 7" />
          <circle cx="84" cy="123" r="2" fill="#c6a56b" stroke="none" />
          <path d="M269 111h20m-20 17h20m-20 17h20" />
        </g>
        <path d="M269 128h20" fill="none" stroke="#c6a56b" strokeWidth="1.2" />
        <g fill="none" stroke="#d1d3d4" strokeWidth="2.6" strokeLinecap="round">
          <path d="M174 119v-8a6 6 0 0 1 12 0v8" />
          <rect x="172" y="119" width="16" height="14" rx="2" fill="#5a6063" />
        </g>
        <g fill="#d1d3d4">
          <circle cx="42" cy="87" r="1.5" /><circle cx="127" cy="87" r="1.5" />
          <circle cx="42" cy="158" r="1.5" /><circle cx="127" cy="158" r="1.5" />
          <circle cx="231" cy="87" r="1.5" /><circle cx="318" cy="87" r="1.5" />
          <circle cx="231" cy="158" r="1.5" /><circle cx="318" cy="158" r="1.5" />
        </g>
      </svg>
    );
  }

  return (
    <svg className="cr-fallback-art" viewBox="0 0 760 300" role="img" aria-label="AI and digital asset bunkers secured by a central lock">
      <defs>
        <linearGradient id="fallbackMetal" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#a0a5a7"/><stop offset=".45" stopColor="#707679"/><stop offset="1" stopColor="#494f52"/></linearGradient>
        <linearGradient id="fallbackInset" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#565c5f"/><stop offset="1" stopColor="#383e41"/></linearGradient>
      </defs>
      <path d="M289 168h42m98 0h42" stroke="#987f56" strokeWidth="2"/>
      <g stroke="#f0f1f2" strokeWidth="1.7" strokeLinejoin="round">
        <path d="m76 116 16-16h176l18 16v105l-16 15H92l-16-15Z" fill="url(#fallbackMetal)"/>
        <path d="m76 116 16-16h176l18 16H92Z" fill="#858b8e"/>
        <path d="m268 116 18-16v105l-16 15V116Z" fill="#4b5154"/>
        <path d="M92 116h176v105H92z" fill="url(#fallbackInset)" strokeOpacity=".55"/>
        <path d="M101 125h158v88H101z" fill="none" stroke="#c8ccce" strokeWidth="1.1"/>
        <path d="M102 207h156" fill="none" stroke="#9a835b" strokeWidth="1.2"/>
        <path d="m474 116 18-16h176l16 16v105l-16 15H492l-18-15Z" fill="url(#fallbackMetal)"/>
        <path d="m474 116 18-16h176l16 16H492Z" fill="#858b8e"/>
        <path d="M474 116h18v105l-18-15Z" fill="#4b5154"/>
        <path d="M492 116h176v105H492z" fill="url(#fallbackInset)" strokeOpacity=".55"/>
        <path d="M502 125h156v88H502z" fill="none" stroke="#c8ccce" strokeWidth="1.1"/>
        <path d="m380 78 49 22-5 70c-3 42-20 68-44 84-24-16-41-42-44-84l-5-70Z" fill="url(#fallbackMetal)"/>
        <path d="m380 89 37 17-4 63c-3 33-15 55-33 69-18-14-30-36-33-69l-4-63Z" fill="#41474a" strokeOpacity=".9"/>
      </g>
      <g fill="none" stroke="#cfd1d2" strokeWidth="1.4" strokeLinecap="round">
        <path d="m155 168 19-19 19 19-19 19-19-19Zm0 0-14-14m52 14 14-14m-52 14-14 14m52-14 14 14"/>
        <circle cx="174" cy="168" r="3" fill="#c6a56b" stroke="none"/>
        <path d="M553 151h27m-27 17h27m-27 17h27"/>
      </g>
      <path d="M553 168h27" fill="none" stroke="#c6a56b" strokeWidth="1.4"/>
      <g fill="none" stroke="#d1d3d4" strokeWidth="4" strokeLinecap="round">
        <path d="M369 151v-10a11 11 0 0 1 22 0v10"/><rect x="365" y="151" width="30" height="23" rx="3" fill="#202325"/>
      </g>
      <g fill="#d1d3d4">
        <circle cx="101" cy="125" r="2"/><circle cx="259" cy="125" r="2"/><circle cx="101" cy="213" r="2"/><circle cx="259" cy="213" r="2"/>
        <circle cx="502" cy="125" r="2"/><circle cx="658" cy="125" r="2"/><circle cx="502" cy="213" r="2"/><circle cx="658" cy="213" r="2"/>
      </g>
    </svg>
  );
}

class SceneErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, _info: ErrorInfo) {
    console.warn('Cognisec 3D scene unavailable; showing the vector fallback.', error);
  }

  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

function supportsWebGL() {
  if (typeof window === 'undefined') return false;
  if (!window.WebGLRenderingContext && !window.WebGL2RenderingContext) return false;
  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!context) return false;
    context.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

function ModelPanel() {
  return (
    <div className="cr-scene-panel cr-panel-ai">
      <div className="cr-panel-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="2.2"/><circle cx="5" cy="6" r="1.5"/><circle cx="19" cy="6" r="1.5"/><circle cx="5" cy="18" r="1.5"/><circle cx="19" cy="18" r="1.5"/><path d="m7 7.5 3.4 3m6.6-3-3.4 3m-6.6 6 3.4-3m6.6 3-3.4-3"/></svg></div>
      <div><span className="cr-panel-kicker">PRIVATE COMPUTE</span><strong>AI Models</strong><small>One protected access layer</small></div>
    </div>
  );
}

function AssetPanel() {
  return (
    <div className="cr-scene-panel cr-panel-assets">
      <div className="cr-asset-symbols" aria-hidden="true">
        <svg viewBox="0 0 24 24"><path d="M12 2.5v19M16.5 6.4c-.8-1-2.2-1.5-4.4-1.5-2.5 0-4.1 1-4.1 2.7 0 4.4 8.4 1.7 8.4 6.3 0 1.9-1.7 3.2-4.5 3.2-2.2 0-3.9-.7-4.9-2"/></svg>
        <svg viewBox="0 0 24 24"><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4 7.5 8 4.7 8-4.7M12 12.2V21"/></svg>
        <svg viewBox="0 0 24 24"><path d="M4 18h16M6 15l4-4 3 2 5-6"/><path d="M15 7h3v3"/></svg>
      </div>
      <div><span className="cr-panel-kicker">ONCHAIN FINANCE</span><strong>Digital assets</strong><small>Asset views · network details</small></div>
    </div>
  );
}

export function CognisecScene() {
  const [webgl] = useState(supportsWebGL);
  const [visible, setVisible] = useState(true);
  const [compact, setCompact] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 700px)').matches);
  const [reduced, setReduced] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mobile = window.matchMedia('(max-width: 700px)');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => { setCompact(mobile.matches); setReduced(reduce.matches); };
    update();
    mobile.addEventListener('change', update);
    reduce.addEventListener('change', update);
    return () => { mobile.removeEventListener('change', update); reduce.removeEventListener('change', update); };
  }, []);

  useEffect(() => {
    const node = root.current;
      if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.05 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const motion = !compact && !reduced && visible;
  const camera = compact
    ? { position: [0, 0, 5.6] as [number, number, number], fov: 34 }
    : { position: [0, 0, 6.2] as [number, number, number], fov: 32 };
  return (
    <div className={`cr-artwork-wrap${compact ? ' is-compact' : ''}`} ref={root} role="img" aria-label="Cognisec secure AI and digital asset platform visualization" data-testid="hero-scene">
      {webgl ? (
        <SceneErrorBoundary fallback={<FallbackArt compact={compact} />}>
          <Canvas
            className="cr-scene-canvas"
            frameloop={motion ? 'always' : 'demand'}
            dpr={compact ? [1, 1.2] : [1, 1.5]}
            camera={camera}
            gl={{ antialias: !compact, alpha: true, powerPreference: 'low-power', failIfMajorPerformanceCaveat: false }}
            fallback={<FallbackArt compact={compact} />}
            shadows={compact ? false : { type: THREE.PCFShadowMap }}
          >
            <StudioScene motion={motion} compact={compact} />
          </Canvas>
        </SceneErrorBoundary>
      ) : <FallbackArt compact={compact} />}
      {!compact && <><ModelPanel /><AssetPanel /></>}
      <div className="cr-scene-label cr-label-ai"><span>01</span> AI BUNKER</div>
      <div className="cr-scene-label cr-label-defi"><span>02</span> DEFI BUNKER</div>
      <div className="cr-scene-caption"><span className="cr-status-dot" /> PLATFORM ARCHITECTURE <i /> SECURITY-FIRST DESIGN</div>
    </div>
  );
}
