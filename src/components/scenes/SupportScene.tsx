import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { AdditiveBlending, BufferGeometry, DoubleSide, Float32BufferAttribute } from 'three';
import type { Group, Mesh } from 'three';
import { DriftingParticles, useIsMobile, prefersReducedMotion } from './shared';

const HOLO_GLASS = { color: '#7dd3fc', transparent: true, opacity: 0.22, roughness: 0.15, metalness: 0.1 } as const;
const HOLO_EDGE = '#38bdf8';

/* Holographic envelope: translucent glass body, cyan frame, lifting flap */
function Envelope() {
  const flap = useRef<Group>(null);
  const body = useRef<Group>(null);
  useFrame(({ clock, pointer }) => {
    if (!flap.current || prefersReducedMotion()) return;
    flap.current.rotation.x = -0.9 + Math.sin(clock.getElapsedTime() * 0.8) * 0.14;
    if (body.current) {
      body.current.rotation.y = -0.5 + Math.sin(clock.getElapsedTime() * 0.25) * 0.1;
      body.current.rotation.x = pointer.y * -0.05;
    }
  });
  return (
    <group ref={body} position={[0, 0.7, 0]} rotation={[0, -0.5, 0]}>
      <mesh>
        <boxGeometry args={[1.6, 1.05, 0.06]} />
        <meshPhysicalMaterial {...HOLO_GLASS} />
      </mesh>
      <mesh>
        <boxGeometry args={[1.62, 1.07, 0.02]} />
        <meshBasicMaterial color={HOLO_EDGE} wireframe transparent opacity={0.4} />
      </mesh>
      <group ref={flap} position={[0, 0.52, 0]}>
        <mesh position={[0, -0.5, 0]} rotation={[0.45, 0, 0]}>
          <planeGeometry args={[1.6, 0.72]} />
          <meshBasicMaterial color={HOLO_EDGE} transparent opacity={0.28} side={DoubleSide} />
        </mesh>
      </group>
      <BurstRings radius={1.35} color={HOLO_EDGE} />
    </group>
  );
}

/* Holographic location pin: cone + sphere + expanding ground ring */
function LocationPin() {
  const ring = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (!ring.current || prefersReducedMotion()) return;
    const t = (clock.getElapsedTime() * 0.5) % 1;
    ring.current.scale.setScalar(0.5 + t * 1.4);
    (ring.current.material as Mesh['material'] & { opacity: number }).opacity = 0.55 * (1 - t);
  });
  return (
    <group position={[2.6, -1.1, 0]}>
      <mesh rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.3, 0.7, 24]} />
        <meshPhysicalMaterial {...HOLO_GLASS} />
      </mesh>
      <mesh position={[0, 0.5, 0]}>
        <sphereGeometry args={[0.17, 20, 20]} />
        <meshBasicMaterial color="#f87171" transparent opacity={0.85} />
      </mesh>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.36, 0]}>
        <torusGeometry args={[0.42, 0.012, 8, 64]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.5} />
      </mesh>
    </group>
  );
}

/* Support headset: metallic arc band + holo ear cups + mic boom */
function Headset() {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current || prefersReducedMotion()) return;
    ref.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.4) * 0.45;
    ref.current.position.y = -1.2 + Math.sin(clock.getElapsedTime() * 0.7) * 0.04;
  });
  const METAL = { color: '#9fb4c8', metalness: 0.9, roughness: 0.3 } as const;
  return (
    <group ref={ref} position={[0, -1.2, 0]} rotation={[0.15, 0, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.72, 0.055, 16, 64, Math.PI]} />
        <meshStandardMaterial {...METAL} />
      </mesh>
      {[-0.72, 0.72].map((x) => (
        <mesh key={x} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.24, 0.24, 0.14, 28]} />
          <meshStandardMaterial color="#0c1a33" metalness={0.7} roughness={0.3} emissive={HOLO_EDGE} emissiveIntensity={0.2} />
        </mesh>
      ))}
      <mesh position={[0.62, -0.42, 0.1]} rotation={[0, 0, -0.7]}>
        <torusGeometry args={[0.34, 0.028, 10, 40, Math.PI * 0.75]} />
        <meshStandardMaterial {...METAL} />
      </mesh>
      <mesh position={[0.32, -0.56, 0.14]}>
        <sphereGeometry args={[0.075, 14, 14]} />
        <meshBasicMaterial color="#34d399" transparent opacity={0.9} />
      </mesh>
    </group>
  );
}

function BurstRings({ radius, color }: { radius: number; color: string }) {
  const a = useRef<Mesh>(null);
  const b = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    const times = [a, b].map((r, i) => (clock.getElapsedTime() * 0.35 + i * 0.5) % 1);
    [a, b].forEach((r, i) => {
      if (!r.current || prefersReducedMotion()) return;
      r.current.scale.setScalar(0.6 + times[i] * 0.9);
      (r.current.material as Mesh['material'] & { opacity: number }).opacity = 0.4 * (1 - times[i]);
    });
  });
  return (
    <>
      {[a, b].map((r, i) => (
        <mesh key={i} ref={r} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[radius, 0.012, 8, 72]} />
          <meshBasicMaterial color={color} transparent opacity={0.35} />
        </mesh>
      ))}
    </>
  );
}

function ConnectionLines() {
  const geo = useMemo(() => {
    const anchors: [number, number, number][] = [
      [-2.2, 0.4, -0.6], [0, 0.7, 0],
      [2.2, 0.1, -0.6], [0, 0.7, 0],
      [0, -0.5, 0], [0, -1.2, 0],
    ];
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(anchors.flatMap((p) => p), 3));
    return g;
  }, []);
  return <lineSegments geometry={geo}><lineBasicMaterial color="#22d3ee" transparent opacity={0.2} /></lineSegments>;
}

export default function SupportScene() {
  const mobile = useIsMobile();
  return (
    <Canvas camera={{ position: [0, 0, 7.2], fov: 46 }} dpr={[1, 1.5]} gl={{ antialias: true, alpha: true }} style={{ position: 'absolute', inset: 0 }}>
      <color attach="background" args={['#05070d']} />
      <fog attach="fog" args={['#05070d', 8, 17]} />
      <ambientLight intensity={0.45} />
      <spotLight position={[4, 5, 4]} angle={0.5} penumbra={0.8} intensity={1.8} color="#38bdf8" />
      <pointLight position={[-4, -2, 3]} intensity={0.9} color="#8b7cf6" />
      <Envelope />
      <LocationPin />
      <Headset />
      {!mobile && <ConnectionLines />}
      <DriftingParticles count={mobile ? 40 : 90} spread={13} color="#38bdf8" seed={130} speed={0.012} />
    </Canvas>
  );
}
