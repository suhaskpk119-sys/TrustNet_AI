import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import { AdditiveBlending } from 'three';
import type { Group, Mesh, Points as ThreePoints } from 'three';
import { DriftingParticles, useIsMobile, prefersReducedMotion } from './shared';

function Shield() {
  const group = useRef<Group>(null);
  const mobile = useIsMobile();
  const reduced = prefersReducedMotion();

  useFrame(({ clock }, delta) => {
    if (!group.current) return;
    if (!reduced) group.current.rotation.y += delta * 0.35;
    const s = 1 + Math.sin(clock.getElapsedTime() * 1.2) * 0.02;
    group.current.scale.setScalar(s * (mobile ? 0.8 : 1));
  });

  return (
    <group ref={group}>
      {/* Shield body (extruded shape approximation) */}
      <mesh>
        <cylinderGeometry args={[0, 1.35, 2.4, 3, 1]} />
        <meshStandardMaterial color="#0c1a33" metalness={0.75} roughness={0.25} emissive="#22d3ee" emissiveIntensity={0.18} />
      </mesh>
      <mesh position={[0, 1.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.28, 0.08, 12, 48]} />
        <meshStandardMaterial color="#0e7490" metalness={0.8} roughness={0.2} emissive="#22d3ee" emissiveIntensity={0.3} />
      </mesh>
      {/* Inner glowing core */}
      <mesh>
        <octahedronGeometry args={[0.55]} />
        <meshBasicMaterial color="#67e8f9" wireframe transparent opacity={0.85} />
      </mesh>
      <RotatingRings />
      <AuthParticles />
    </group>
  );
}

function RotatingRings() {
  const r1 = useRef<Mesh>(null);
  const r2 = useRef<Mesh>(null);
  const r3 = useRef<Mesh>(null);
  useFrame(({ clock }, delta) => {
    if (r1.current) r1.current.rotation.z += delta * 0.5;
    if (r2.current) r2.current.rotation.z -= delta * 0.3;
    if (r3.current) r3.current.rotation.z += delta * 0.2;
  });
  return (
    <group>
      <mesh ref={r1} rotation={[Math.PI / 2.1, 0, 0]}>
        <torusGeometry args={[2.2, 0.015, 8, 128]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.55} />
      </mesh>
      <mesh ref={r2} rotation={[Math.PI / 1.7, 0.4, 0]}>
        <torusGeometry args={[2.6, 0.01, 8, 128]} />
        <meshBasicMaterial color="#8b7cf6" transparent opacity={0.4} />
      </mesh>
      <mesh ref={r3} rotation={[Math.PI / 2.6, 0, 0.3]}>
        <torusGeometry args={[3.0, 0.008, 8, 128]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.3} />
      </mesh>
    </group>
  );
}

function AuthParticles() {
  const ref = useRef<ThreePoints>(null);
  const positions = useMemo(() => {
    const n = 90;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      // particles spiralling toward the shield (authentication stream)
      const a = i * 0.7;
      const r = 3.5 - (i % 30) * 0.11;
      arr[i * 3] = Math.cos(a) * r;
      arr[i * 3 + 1] = Math.sin(a * 2) * 1.6;
      arr[i * 3 + 2] = Math.sin(a) * r;
    }
    return arr;
  }, []);
  useFrame(({ clock }) => {
    if (ref.current && !prefersReducedMotion()) {
      ref.current.rotation.y = clock.getElapsedTime() * 0.25;
    }
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#67e8f9" size={0.045} transparent opacity={0.75} sizeAttenuation depthWrite={false} blending={AdditiveBlending} />
    </points>
  );
}

function Portal() {
  const ref = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current || prefersReducedMotion()) return;
    (ref.current.material as any).opacity = 0.1 + Math.abs(Math.sin(clock.getElapsedTime() * 0.6)) * 0.08;
  });
  return (
    <mesh position={[0, 0, -3]} ref={ref}>
      <circleGeometry args={[3.6, 64]} />
      <meshBasicMaterial color="#22d3ee" transparent opacity={0.12} />
    </mesh>
  );
}

export default function GatewayScene() {
  return (
    <Canvas
      camera={{ position: [0, 0, 8], fov: 48 }}
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: true }}
      style={{ position: 'absolute', inset: 0 }}
    >
      <ambientLight intensity={0.5} />
      <pointLight position={[4, 4, 6]} intensity={0.9} color="#22d3ee" />
      <pointLight position={[-4, -2, 4]} intensity={0.4} color="#8b7cf6" />
      <Portal />
      <Float speed={1.2} floatIntensity={0.4}>
        <Shield />
      </Float>
      <DriftingParticles count={70} spread={16} color="#38bdf8" seed={99} speed={0.015} />
    </Canvas>
  );
}
