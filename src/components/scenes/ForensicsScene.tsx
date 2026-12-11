import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import type { Group, Mesh } from 'three';
import { DriftingParticles, useIsMobile, prefersReducedMotion } from './shared';

function Document({ position, color, delay }: { position: [number, number, number]; color: string; delay: number }) {
  const ref = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current || prefersReducedMotion()) return;
    const t = (clock.getElapsedTime() * 0.35 + delay) % 1;
    // drift toward centre as the "AI scanner" consumes it
    ref.current.position.x = position[0] * (1 - t * 0.55);
    ref.current.position.y = position[1] * (1 - t * 0.55);
    ref.current.rotation.z = Math.sin(clock.getElapsedTime() + delay * 10) * 0.1;
  });
  return (
    <Float speed={1.4} floatIntensity={0.5}>
      <mesh ref={ref} position={position} rotation={[0, 0.3, 0]}>
        <boxGeometry args={[0.85, 1.1, 0.045]} />
        <meshStandardMaterial color="#0c1a33" metalness={0.4} roughness={0.4} emissive={color} emissiveIntensity={0.25} />
      </mesh>
    </Float>
  );
}

function AiScanner() {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current || prefersReducedMotion()) return;
    ref.current.rotation.y = clock.getElapsedTime() * 0.7;
    ref.current.rotation.x = Math.sin(clock.getElapsedTime() * 0.5) * 0.4;
  });
  return (
    <group ref={ref}>
      {/* Central holographic analysis core */}
      <mesh>
        <icosahedronGeometry args={[0.65, 1]} />
        <meshBasicMaterial color="#22d3ee" wireframe transparent opacity={0.7} />
      </mesh>
      <mesh>
        <icosahedronGeometry args={[0.5, 1]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.15} />
      </mesh>
      {/* Magnifying-glass ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.95, 0.02, 8, 64]} />
        <meshBasicMaterial color="#67e8f9" transparent opacity={0.7} />
      </mesh>
    </group>
  );
}

function Timeline() {
  const ref = useRef<Group>(null);
  const steps = useMemo(() => [-2.2, -1.1, 0, 1.1, 2.2], []);
  useFrame(({ clock }) => {
    if (!ref.current || prefersReducedMotion()) return;
    ref.current.position.y = -2.4 + Math.sin(clock.getElapsedTime() * 0.6) * 0.06;
  });
  return (
    <group ref={ref} position={[0, -2.4, 1]}>
      <mesh>
        <boxGeometry args={[5.2, 0.03, 0.03]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.5} />
      </mesh>
      {steps.map((x, i) => (
        <mesh key={i} position={[x, 0, 0]}>
          <sphereGeometry args={[0.09, 12, 12]} />
          <meshBasicMaterial color={i < 3 ? '#34d399' : '#8b7cf6'} transparent opacity={0.9} />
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
      <ambientLight intensity={0.55} />
      <pointLight position={[2, 3, 4]} intensity={0.7} color="#8b7cf6" />

      <AiScanner />
      <Timeline />

      <Document position={[-3.2, 1.3, -1]} color="#22d3ee" delay={0} />
      <Document position={[3.2, 1.5, -1.4]} color="#34d399" delay={0.3} />
      {!mobile && <Document position={[-2.6, -1.4, -0.6]} color="#fbbf24" delay={0.6} />}
      {!mobile && <Document position={[2.8, -1.2, -0.8]} color="#f87171" delay={0.9} />}

      <DriftingParticles count={mobile ? 40 : 90} spread={12} color="#8b7cf6" seed={33} speed={0.018} />
    </Canvas>
  );
}
