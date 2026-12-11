import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, Color } from 'three';
import type { Points as ThreePoints, Group, Mesh } from 'three';

export function useParticleField(count: number, spread: number, seedOffset = 0): Float32Array {
  return useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const s = Math.sin(i * 12.9898 + seedOffset) * 43758.5453;
      const r1 = s - Math.floor(s);
      const r2 = Math.sin(i * 78.233 + seedOffset) * 43758.5453;
      const r3 = Math.sin(i * 43.123 + seedOffset) * 43758.5453;
      arr[i * 3] = (r1 - 0.5) * spread;
      arr[i * 3 + 1] = (r2 - 0.5) * spread;
      arr[i * 3 + 2] = (r3 - 0.5) * spread * 0.5;
    }
    return arr;
  }, [count, spread, seedOffset]);
}

export function DriftingParticles({
  count = 120,
  spread = 14,
  color = '#22d3ee',
  size = 0.035,
  speed = 0.02,
  seed = 1,
}: {
  count?: number;
  spread?: number;
  color?: string;
  size?: number;
  speed?: number;
  seed?: number;
}) {
  const ref = useRef<ThreePoints>(null);
  const positions = useParticleField(count, spread, seed);

  useFrame((_, delta) => {
    if (ref.current) {
      ref.current.rotation.y += delta * speed;
      ref.current.rotation.x += delta * speed * 0.4;
    }
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color={color}
        size={size}
        transparent
        opacity={0.55}
        sizeAttenuation
        depthWrite={false}
        blending={AdditiveBlending}
      />
    </points>
  );
}

export function GlowGroup({
  children,
  radius = 1,
  speed = 0.2,
}: {
  children: React.ReactNode;
  radius?: number;
  speed?: number;
}) {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.rotation.y = clock.getElapsedTime() * speed;
    }
  });
  return (
    <group ref={ref} scale={radius}>
      {children}
    </group>
  );
}

export function ScanningRing({
  radius = 2,
  color = '#f87171',
  tilt = Math.PI / 2.4,
  speed = 1,
}: {
  radius?: number;
  color?: string;
  tilt?: number;
  speed?: number;
}) {
  const ref = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (ref.current) {
      const s = 0.85 + ((clock.getElapsedTime() * speed) % 1) * 0.4;
      ref.current.scale.setScalar(s);
      (ref.current.material as any).opacity = 0.5 * (1 - (((clock.getElapsedTime() * speed) % 1) - 0.5) ** 2 * 4);
    }
  });
  return (
    <mesh ref={ref} rotation={[tilt, 0, 0]}>
      <torusGeometry args={[radius, 0.015, 8, 96]} />
      <meshBasicMaterial color={color} transparent opacity={0.5} />
    </mesh>
  );
}

export function useIsMobile(): boolean {
  return useMemo(() => typeof window !== 'undefined' && window.innerWidth < 640, []);
}

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const C = {
  cyan: new Color('#22d3ee'),
  blue: new Color('#38bdf8'),
  violet: new Color('#8b7cf6'),
  red: new Color('#f87171'),
  green: new Color('#34d399'),
  amber: new Color('#fbbf24'),
  navy: new Color('#050b18'),
};
