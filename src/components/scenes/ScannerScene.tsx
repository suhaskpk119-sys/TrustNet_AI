import { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import type { Group, Mesh } from 'three';
import { DriftingParticles, useIsMobile, prefersReducedMotion } from './shared';

function Phone() {
  const group = useRef<Group>(null);
  const mobile = useIsMobile();
  const reduced = prefersReducedMotion();
  const [phase, setPhase] = useState(0); // 0 scanning, 1 particle burst, 2 hologram

  useFrame(({ clock }, delta) => {
    if (reduced) return;
    const t = clock.getElapsedTime() % 8;
    setPhase(t < 3 ? 0 : t < 4.5 ? 1 : 2);
    if (group.current) {
      group.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.4) * 0.3;
    }
  });

  return (
    <group ref={group} scale={mobile ? 0.8 : 1} position={[0, -0.2, 0]}>
      <Float speed={1.2} floatIntensity={0.6}>
        {/* Phone body */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[1.6, 3.1, 0.14]} />
          <meshStandardMaterial color="#0c1a33" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0, 0.075]}>
          <planeGeometry args={[1.45, 2.95]} />
          <meshBasicMaterial color="#0e7490" transparent opacity={0.25} />
        </mesh>

        {/* Holographic QR on screen */}
        <QrGrid visible={phase === 0 || phase === 1} burst={phase === 1} />
      </Float>

      {/* Laser scan bar */}
      {phase === 0 && (
        <ScanBeam />
      )}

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
            <Float key={i} speed={2} floatIntensity={0.5}>
              <mesh position={pos as unknown as [number, number, number]}>
                <planeGeometry args={[w, 0.55]} />
                <meshBasicMaterial color="#22d3ee" transparent opacity={0.16} />
              </mesh>
              <mesh position={pos as unknown as [number, number, number]}>
                <planeGeometry args={[w, 0.55]} />
                <meshBasicMaterial color={i === 1 ? '#34d399' : '#38bdf8'} wireframe transparent opacity={0.5} />
              </mesh>
            </Float>
          ))}
          {/* Alert shield - red for suspicious demo, green for clean */}
          <Float speed={1.5} floatIntensity={0.7}>
            <mesh position={[0, 2.1, 0]} rotation={[0, 0.3, 0]}>
              <octahedronGeometry args={[0.42]} />
              <meshBasicMaterial color="#34d399" wireframe transparent opacity={0.8} />
            </mesh>
          </Float>
        </>
      )}

      <DriftingParticles count={mobile ? 40 : 90} spread={10} color="#22d3ee" seed={21} speed={0.02} />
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
      (ref.current.material as any).opacity = 0.85;
    }
  });
  return (
    <mesh ref={ref} position={[0, 0, 0.16]}>
      <planeGeometry args={[1.5, 0.045]} />
      <meshBasicMaterial color="#f87171" transparent opacity={0.85} />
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
  return (
    <Canvas
      camera={{ position: [0, 0, 7.5], fov: 46 }}
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: true }}
      style={{ position: 'absolute', inset: 0 }}
    >
      <ambientLight intensity={0.6} />
      <pointLight position={[3, 4, 5]} intensity={0.8} color="#22d3ee" />
      <Phone />
    </Canvas>
  );
}
