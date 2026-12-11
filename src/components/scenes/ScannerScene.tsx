import { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { AdditiveBlending } from 'three';
import type { Group, Mesh } from 'three';
import { DriftingParticles, useIsMobile, prefersReducedMotion } from './shared';

const BODY = { color: '#111c2e', metalness: 0.85, roughness: 0.32 } as const;
const RAIL = { color: '#67e8f9', metalness: 0.7, roughness: 0.25 } as const;

function Phone() {
  const group = useRef<Group>(null);
  const mobile = useIsMobile();
  const reduced = prefersReducedMotion();
  const [phase, setPhase] = useState(0); // 0 scanning, 1 particle burst, 2 hologram

  useFrame(({ clock, pointer }, delta) => {
    if (reduced) return;
    const t = clock.getElapsedTime() % 8;
    setPhase(t < 3 ? 0 : t < 4.5 ? 1 : 2);
    if (group.current) {
      // gentle cinematic sway instead of playful float
      group.current.rotation.y += (pointer.x * 0.22 + Math.sin(t * 0.3) * 0.08 - group.current.rotation.y) * delta * 2;
      group.current.rotation.x += (pointer.y * -0.1 - group.current.rotation.x) * delta * 2;
    }
  });

  return (
    <group ref={group} scale={mobile ? 0.8 : 1} position={[0, -0.2, 0]}>
      {/* Phone body: glass front + brushed frame */}
      <mesh>
        <boxGeometry args={[1.6, 3.1, 0.14]} />
        <meshStandardMaterial {...BODY} />
      </mesh>
      <mesh position={[0, 0, 0.075]}>
        <planeGeometry args={[1.45, 2.95]} />
        <meshPhysicalMaterial color="#0b2237" transparent opacity={0.55} roughness={0.12} metalness={0.1} />
      </mesh>
      <mesh position={[0, 1.36, 0.078]}>
        <circleGeometry args={[0.03, 12]} />
        <meshBasicMaterial color="#1e3a5f" />
      </mesh>

      {/* Holographic QR on screen */}
      <QrGrid visible={phase === 0 || phase === 1} burst={phase === 1} />

      {/* Laser scan bar */}
      {phase === 0 && <ScanBeam />}

      {/* Particle burst after scanning */}
      {phase === 1 && <BurstParticles />}

      {/* Floating holographic UPI detail cards */}
      {phase === 2 && (
        <>
          {[
            { pos: [-2.4, 1.0, -0.5] as const, label: 'PAYEE', w: 1.7 },
            { pos: [2.4, 0.4, -0.5] as const, label: 'AMOUNT', w: 1.4 },
            { pos: [-2.2, -1.1, -0.5] as const, label: 'NOTE', w: 1.3 },
          ].map(({ pos, label, w }, i) => (
            <HoloCard key={i} position={pos as unknown as [number, number, number]} width={w} accent={i === 1 ? '#34d399' : '#38bdf8'} />
          ))}
          {/* Result shield - green octahedron for a clean demo verdict */}
          <mesh position={[0, 2.15, 0]} rotation={[0, 0.3, 0]}>
            <octahedronGeometry args={[0.36]} />
            <meshPhysicalMaterial color="#34d399" transparent opacity={0.7} roughness={0.2} metalness={0.3} />
          </mesh>
        </>
      )}

      <DriftingParticles count={mobile ? 40 : 90} spread={10} color="#22d3ee" seed={21} speed={0.02} />
    </group>
  );
}

function HoloCard({ position, width, accent }: { position: [number, number, number]; width: number; accent: string }) {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current || prefersReducedMotion()) return;
    ref.current.position.y = position[1] + Math.sin(clock.getElapsedTime() * 0.9 + position[0]) * 0.05;
  });
  return (
    <group ref={ref} position={position} rotation={[0, 0.12, 0]}>
      <mesh>
        <planeGeometry args={[width, 0.55]} />
        <meshPhysicalMaterial color="#7dd3fc" transparent opacity={0.14} roughness={0.2} metalness={0.1} />
      </mesh>
      <mesh>
        <planeGeometry args={[width, 0.55]} />
        <meshBasicMaterial color={accent} wireframe transparent opacity={0.4} />
      </mesh>
      <mesh position={[width / 2 - 0.12, 0, 0.005]}>
        <circleGeometry args={[0.045, 16]} />
        <meshBasicMaterial color={accent} transparent opacity={0.9} />
      </mesh>
    </group>
  );
}

function QrGrid({ visible, burst }: { visible: boolean; burst: boolean }) {
  const cells = useMemo(() => {
    const arr: { x: number; y: number; z: number }[] = [];
    const n = 7;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const isAnchor = (r < 2 && c < 2) || (r < 2 && c >= n - 2) || (r >= n - 2 && c < 2);
        const on = isAnchor || (r + c) % 2 === 0;
        if (on) arr.push({ x: -0.6 + c * 0.2, y: 0.6 - r * 0.2, z: 0.15 });
      }
    }
    return arr;
  }, []);

  const group = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!group.current) return;
    if (burst) {
      const t = Math.min(1, (clock.getElapsedTime() % 8) - 3);
      group.current.children.forEach((child, i) => {
        const dir = 0.5 + ((i * 37) % 10) / 5;
        child.position.set(
          (child.position.x || 0) * (1 + t * dir),
          (child.position.y || 0) * (1 + t * dir),
          t * 2.5,
        );
      });
    }
  });

  if (!visible) return null;
  return (
    <group ref={group}>
      {cells.map((c, i) => (
        <mesh key={i} position={[c.x, c.y, c.z]}>
          <planeGeometry args={[0.16, 0.16]} />
          <meshBasicMaterial color="#67e8f9" transparent opacity={burst ? 0.8 : 0.95} />
        </mesh>
      ))}
    </group>
  );
}

function ScanBeam() {
  const ref = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (ref.current) {
      const t = (clock.getElapsedTime() % 3) / 3;
      ref.current.position.y = 1.4 - t * 2.8;
      (ref.current.material as Mesh['material'] & { opacity: number }).opacity = 0.85;
    }
  });
  return (
    <mesh ref={ref} position={[0, 0, 0.16]}>
      <planeGeometry args={[1.5, 0.045]} />
      <meshBasicMaterial color="#f87171" transparent opacity={0.85} blending={AdditiveBlending} depthWrite={false} />
    </mesh>
  );
}

function BurstParticles() {
  const ref = useRef<Group>(null);
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.z += delta * 0.5;
  });
  return (
    <group ref={ref}>
      {Array.from({ length: 24 }, (_, i) => {
        const a = (i / 24) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 1.2, Math.sin(a) * 1.2, 0.3]}>
            <sphereGeometry args={[0.03, 6, 6]} />
            <meshBasicMaterial color="#67e8f9" transparent opacity={0.8} />
          </mesh>
        );
      })}
    </group>
  );
}

export default function ScannerScene() {
  const mobile = useIsMobile();
  return (
    <Canvas
      camera={{ position: [0, 0, 7.5], fov: 46 }}
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: true }}
      style={{ position: 'absolute', inset: 0 }}
    >
      <color attach="background" args={['#05070d']} />
      <fog attach="fog" args={['#05070d', 8, 17]} />
      <ambientLight intensity={0.4} />
      {/* Key light from upper left, cool rim from behind right */}
      <spotLight position={[-4, 5, 5]} angle={0.55} penumbra={0.8} intensity={2.2} color="#38bdf8" />
      <spotLight position={[4, 1, -3]} angle={0.6} penumbra={0.9} intensity={1.2} color="#8b7cf6" />
      <pointLight position={[3, 4, 5]} intensity={0.5} color="#22d3ee" />
      <Phone />
    </Canvas>
  );
}
