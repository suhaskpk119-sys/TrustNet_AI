import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { DoubleSide, AdditiveBlending } from 'three';
import type { Group, Mesh, PointLight } from 'three';
import { DriftingParticles, useIsMobile, prefersReducedMotion } from './shared';

const METAL = { color: '#8ea3b8', metalness: 0.92, roughness: 0.26 } as const;

function GatewayGroup({ mobile }: { mobile: boolean }) {
  const group = useRef<Group>(null);
  useFrame(({ clock, pointer }) => {
    if (!group.current || prefersReducedMotion()) return;
    const t = clock.getElapsedTime();
    group.current.rotation.y += Math.sin(t * 0.22) * 0.00045;
    group.current.rotation.x += (pointer.y * -0.07 - group.current.rotation.x) * 0.02;
  });

  return (
    <group ref={group} position={[0, -0.2, 0]}>
      {/* Metallic shield crest: two nested half-cylinder shells */}
      <mesh position={[0, 0.35, 0]} scale={[1.45, 1.75, 0.42]}>
        <cylinderGeometry args={[1, 1, 1, 32, 1, false, 0, Math.PI]} />
        <meshStandardMaterial {...METAL} side={DoubleSide} />
      </mesh>
      <mesh position={[0, 0.35, 0.005]} scale={[1.28, 1.58, 0.36]}>
        <cylinderGeometry args={[1, 1, 1, 32, 1, false, 0, Math.PI]} />
        <meshStandardMaterial color="#0b1526" metalness={0.6} roughness={0.35} side={DoubleSide} />
      </mesh>

      {/* Central lock: machined shackle + body + subtle cyan keyway */}
      <mesh position={[0, 1.02, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.33, 0.07, 20, 48, Math.PI]} />
        <meshStandardMaterial {...METAL} />
      </mesh>
      <mesh position={[0, 0.55, 0.1]}>
        <boxGeometry args={[0.52, 0.6, 0.26]} />
        <meshStandardMaterial {...METAL} />
      </mesh>
      <mesh position={[0, 0.58, 0.24]}>
        <cylinderGeometry args={[0.065, 0.065, 0.05, 20]} />
        <meshStandardMaterial color="#22d3ee" metalness={0.4} roughness={0.3} emissive="#0e7490" emissiveIntensity={0.55} />
      </mesh>

      {/* Two gyroscopic holographic rings, tilted and counter-rotating */}
      <RotatingRing radius={2.1} tilt={[1.15, 0, 0.35]} speed={0.14} color="#22d3ee" opacity={0.5} />
      <RotatingRing radius={2.55} tilt={[1.05, 0, -0.5]} speed={-0.1} color="#8b7cf6" opacity={0.35} mobile={mobile} />

      {!mobile && <AuthParticles />}
      <ScannerLight />
    </group>
  );
}

function RotatingRing({
  radius,
  tilt,
  speed,
  color,
  opacity,
  mobile,
}: {
  radius: number;
  tilt: [number, number, number];
  speed: number;
  color: string;
  opacity: number;
  mobile?: boolean;
}) {
  const ref = useRef<Group>(null);
  useFrame((_, delta) => {
    if (ref.current && !prefersReducedMotion()) ref.current.rotation.z += delta * speed;
  });
  return (
    <group rotation={tilt}>
      <group ref={ref}>
        <mesh>
          <torusGeometry args={[radius, 0.014, 8, 128]} />
          <meshBasicMaterial color={color} transparent opacity={opacity} />
        </mesh>
        {!mobile && (
          <mesh position={[radius, 0, 0]}>
            <sphereGeometry args={[0.05, 10, 10]} />
            <meshBasicMaterial color={color} transparent opacity={0.85} />
          </mesh>
        )}
      </group>
    </group>
  );
}

function AuthParticles() {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current || prefersReducedMotion()) return;
    const t = clock.getElapsedTime();
    ref.current.children.forEach((child, i) => {
      const a = t * 0.25 + (i / ref.current!.children.length) * Math.PI * 2;
      const r = 3.4 - ((t * 0.12 + i * 0.31) % 2.6);
      child.position.set(Math.cos(a) * r, (t * 0.18 + i * 0.5) % 5 - 2.2, Math.sin(a) * r);
      (child as Mesh & { material: { opacity: number } }).material.opacity = 0.5 * (r / 3.4);
    });
  });
  return (
    <group ref={ref}>
      {Array.from({ length: 26 }, (_, i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.032, 6, 6]} />
          <meshBasicMaterial color="#67e8f9" transparent opacity={0.5} blending={AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

function ScannerLight() {
  const light = useRef<PointLight>(null);
  useFrame(({ clock }) => {
    if (!light.current || prefersReducedMotion()) return;
    light.current.intensity = 1.4 + Math.sin(clock.getElapsedTime() * 0.9) * 0.5;
  });
  return <pointLight ref={light} position={[0, 0, 3]} intensity={1.6} color="#22d3ee" distance={12} decay={2} />;
}

export default function GatewayScene() {
  const mobile = useIsMobile();
  return (
    <Canvas camera={{ position: [0, 0.8, 6.4], fov: 42 }} dpr={[1, 1.5]} gl={{ antialias: true, alpha: true }} style={{ position: 'absolute', inset: 0 }}>
      <color attach="background" args={['#05070d']} />
      <fog attach="fog" args={['#05070d', 7, 16]} />
      <ambientLight intensity={0.35} />
      <spotLight position={[-5, 6, 4]} angle={0.5} penumbra={0.8} intensity={2.2} color="#38bdf8" />
      <spotLight position={[5, -3, 3]} angle={0.6} penumbra={0.9} intensity={1.1} color="#8b7cf6" />
      <GatewayGroup mobile={mobile} />
      {!mobile && <DriftingParticles count={70} spread={16} color="#1e4a6b" seed={90} speed={0.01} />}
    </Canvas>
  );
}
