import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { DoubleSide } from 'three';
import type { Group, Mesh } from 'three';
import { DriftingParticles, useIsMobile, prefersReducedMotion } from './shared';

/* Evidence items drift from the edges into the AI analysis core, losing opacity as they are consumed */
function EvidenceItem({
  position,
  color,
  kind,
}: {
  position: [number, number, number];
  color: string;
  kind: 'folder' | 'receipt' | 'message';
}) {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current || prefersReducedMotion()) return;
    const t = (clock.getElapsedTime() * 0.22 + position[0] * 0.13 + position[1] * 0.29) % 1.35;
    const ease = Math.min(1, t);
    ref.current.position.x = position[0] * (1 - ease * 0.62);
    ref.current.position.y = position[1] * (1 - ease * 0.62) + Math.sin(t * 6) * 0.04;
    ref.current.rotation.z = Math.sin(clock.getElapsedTime() * 0.6 + position[2]) * 0.08;
    ref.current.children.forEach((c) => {
      const mat = (c as Mesh).material as (Mesh['material'] & { opacity: number }) | undefined;
      if (mat && 'transparent' in mat) mat.opacity = 0.9 * (1 - ease * 0.75);
    });
  });

  return (
    <group ref={ref} position={position} rotation={[0, 0.3, 0]}>
      {kind === 'folder' && <FolderShape color={color} />}
      {kind === 'receipt' && <ReceiptShape color={color} />}
      {kind === 'message' && <MessageShape color={color} />}
    </group>
  );
}

function FolderShape({ color }: { color: string }) {
  return (
    <>
      <mesh>
        <boxGeometry args={[0.95, 1.25, 0.05]} />
        <meshStandardMaterial color="#0c1a33" metalness={0.5} roughness={0.35} transparent opacity={0.95} />
      </mesh>
      <mesh position={[0, 0.55, 0.04]}>
        <boxGeometry args={[0.4, 0.14, 0.02]} />
        <meshStandardMaterial color={color} metalness={0.4} roughness={0.4} transparent opacity={0.9} />
      </mesh>
      <mesh>
        <boxGeometry args={[0.97, 1.27, 0.005]} />
        <meshBasicMaterial color={color} wireframe transparent opacity={0.35} />
      </mesh>
    </>
  );
}

function ReceiptShape({ color }: { color: string }) {
  return (
    <>
      <mesh>
        <cylinderGeometry args={[0.3, 0.3, 0.5, 4, 1]} />
        <meshStandardMaterial color="#0c1a33" metalness={0.35} roughness={0.5} transparent opacity={0.9} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[0.31, 0.31, 0.52, 4, 1]} />
        <meshBasicMaterial color={color} wireframe transparent opacity={0.4} />
      </mesh>
    </>
  );
}

function MessageShape({ color }: { color: string }) {
  return (
    <>
      <mesh>
        <boxGeometry args={[1.05, 0.68, 0.04]} />
        <meshStandardMaterial color="#0c1a33" metalness={0.45} roughness={0.4} transparent opacity={0.9} />
      </mesh>
      <mesh position={[0, 0.12, 0.04]} rotation={[0.5, 0, 0]}>
        <planeGeometry args={[1.0, 0.4]} />
        <meshBasicMaterial color={color} transparent opacity={0.55} side={DoubleSide} />
      </mesh>
      <mesh>
        <boxGeometry args={[1.07, 0.7, 0.005]} />
        <meshBasicMaterial color={color} wireframe transparent opacity={0.35} />
      </mesh>
    </>
  );
}

/* Central AI analysis core: layered glass icosahedron with orbiting scan ring */
function AiCore() {
  const ref = useRef<Group>(null);
  const ring = useRef<Mesh>(null);
  useFrame(({ clock }, delta) => {
    if (ref.current) {
      if (!prefersReducedMotion()) ref.current.rotation.y += delta * 0.35;
      ref.current.rotation.x = Math.sin(clock.getElapsedTime() * 0.4) * 0.25;
    }
    if (ring.current && !prefersReducedMotion()) {
      ring.current.rotation.z = clock.getElapsedTime() * 0.5;
      ring.current.rotation.x = Math.PI / 2 + Math.sin(clock.getElapsedTime() * 0.3) * 0.3;
    }
  });
  return (
    <group ref={ref}>
      <mesh>
        <icosahedronGeometry args={[0.62, 1]} />
        <meshPhysicalMaterial color="#7dd3fc" transparent opacity={0.16} roughness={0.15} metalness={0.2} />
      </mesh>
      <mesh>
        <icosahedronGeometry args={[0.64, 1]} />
        <meshBasicMaterial color="#22d3ee" wireframe transparent opacity={0.6} />
      </mesh>
      <mesh ref={ring} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.98, 0.018, 10, 72]} />
        <meshStandardMaterial color="#67e8f9" metalness={0.85} roughness={0.2} emissive="#0e7490" emissiveIntensity={0.4} />
      </mesh>
    </group>
  );
}

/* Case timeline forms below the core as events are analysed */
function Timeline() {
  const ref = useRef<Group>(null);
  const steps = useMemo(() => [-2.2, -1.1, 0, 1.1, 2.2], []);
  useFrame(({ clock }) => {
    if (!ref.current || prefersReducedMotion()) return;
    ref.current.position.y = -2.4 + Math.sin(clock.getElapsedTime() * 0.5) * 0.04;
  });
  return (
    <group ref={ref} position={[0, -2.4, 1]}>
      <mesh>
        <boxGeometry args={[5.2, 0.025, 0.025]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.45} />
      </mesh>
      {steps.map((x, i) => (
        <mesh key={i} position={[x, 0, 0]}>
          <sphereGeometry args={[0.08, 14, 14]} />
          <meshBasicMaterial color={i < 3 ? '#34d399' : '#8b7cf6'} transparent opacity={0.85} />
        </mesh>
      ))}
    </group>
  );
}

export default function ForensicsScene() {
  const mobile = useIsMobile();
  return (
    <Canvas
      camera={{ position: [0, 0, 7], fov: 50 }}
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: true }}
      style={{ position: 'absolute', inset: 0 }}
    >
      <color attach="background" args={['#05070d']} />
      <fog attach="fog" args={['#05070d', 7.5, 16]} />
      <ambientLight intensity={0.4} />
      <spotLight position={[0, 5, 5]} angle={0.55} penumbra={0.85} intensity={2.2} color="#38bdf8" />
      <pointLight position={[-4, -2, 3]} intensity={0.9} color="#8b7cf6" />
      <pointLight position={[0, 0, 2.2]} intensity={0.7} color="#22d3ee" distance={5} />

      <AiCore />
      <Timeline />

      <EvidenceItem position={[-3.2, 1.3, -1]} color="#22d3ee" kind="folder" />
      <EvidenceItem position={[3.2, 1.5, -1.4]} color="#34d399" kind="receipt" />
      {!mobile && <EvidenceItem position={[-2.6, -1.4, -0.6]} color="#fbbf24" kind="message" />}
      {!mobile && <EvidenceItem position={[2.8, -1.2, -0.8]} color="#f87171" kind="message" />}

      <DriftingParticles count={mobile ? 40 : 90} spread={12} color="#8b7cf6" seed={33} speed={0.018} />
    </Canvas>
  );
}
