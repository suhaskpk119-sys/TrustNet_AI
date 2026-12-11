import { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { BufferGeometry, Float32BufferAttribute } from 'three';
import type { Group, Mesh } from 'three';
import { DriftingParticles, useIsMobile, prefersReducedMotion } from './shared';

function InvestigationFile() {
  const ref = useRef<Group>(null);
  useFrame(({ clock }, delta) => {
    if (!ref.current || prefersReducedMotion()) return;
    ref.current.rotation.y += (Math.sin(clock.getElapsedTime() * 0.35) * 0.35 - ref.current.rotation.y) * delta * 2;
    ref.current.position.y = 0.4 + Math.sin(clock.getElapsedTime() * 0.6) * 0.03;
  });
  return (
    <group ref={ref} position={[0, 0.4, 0]}>
      {/* File folder */}
      <mesh rotation={[0.15, 0, 0]}>
        <boxGeometry args={[2.4, 3.2, 0.14]} />
        <meshStandardMaterial color="#0c1a33" metalness={0.55} roughness={0.35} emissive="#22d3ee" emissiveIntensity={0.12} />
      </mesh>
      <mesh position={[0, 1.5, 0.09]} rotation={[0.15, 0, 0]}>
        <boxGeometry args={[2.4, 0.5, 0.05]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.25} />
      </mesh>
    </group>
  );
}

function EvidenceCard({
  position,
  color,
  selected,
  onSelect,
}: {
  position: [number, number, number];
  color: string;
  selected: boolean;
  onSelect: () => void;
}) {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current || prefersReducedMotion()) return;
    ref.current.position.y = position[1] + Math.sin(clock.getElapsedTime() * 0.8 + position[0]) * 0.04;
  });
  return (
    <group ref={ref}>
      <mesh
        position={position}
        rotation={[0, -0.3, 0]}
        onPointerDown={(e) => {
          e.stopPropagation();
          onSelect();
        }}
        onPointerOver={() => (document.body.style.cursor = 'pointer')}
        onPointerOut={() => (document.body.style.cursor = 'default')}
      >
        <boxGeometry args={[1.1, 0.75, 0.05]} />
        <meshPhysicalMaterial color={color} transparent opacity={selected ? 0.35 : 0.16} roughness={0.2} metalness={0.1} />
      </mesh>
      <mesh position={position} rotation={[0, -0.3, 0]}>
        <boxGeometry args={[1.1, 0.75, 0.05]} />
        <meshBasicMaterial color={color} wireframe transparent opacity={selected ? 0.9 : 0.45} />
      </mesh>
      {selected && <ScanBeam position={position} color={color} />}
    </group>
  );
}

function ScanBeam({ position, color }: { position: [number, number, number]; color: string }) {
  const ref = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = (clock.getElapsedTime() % 1.6) / 1.6;
    ref.current.position.set(position[0], position[1] + 0.37 - t * 0.74, position[2] + 0.05);
    ref.current.visible = t < 0.9;
  });
  return (
    <mesh ref={ref} rotation={[0, -0.3, 0]}>
      <planeGeometry args={[1.1, 0.03]} />
      <meshBasicMaterial color={color} transparent opacity={0.9} />
    </mesh>
  );
}

function Magnifier() {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current || prefersReducedMotion()) return;
    const t = (Math.sin(clock.getElapsedTime() * 0.5) + 1) / 2;
    ref.current.position.set(-3 + t * 6, 1.2 + Math.sin(clock.getElapsedTime()) * 0.3, 2.2);
    ref.current.rotation.z = Math.sin(clock.getElapsedTime() * 0.8) * 0.15;
  });
  return (
    <group ref={ref}>
      {/* Lens */}
      <mesh>
        <torusGeometry args={[0.45, 0.05, 12, 48]} />
        <meshStandardMaterial color="#67e8f9" metalness={0.8} roughness={0.2} />
      </mesh>
      <mesh>
        <circleGeometry args={[0.45, 32]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.12} />
      </mesh>
      {/* Handle */}
      <mesh position={[0.65, -0.65, 0]} rotation={[0, 0, -Math.PI / 4]}>
        <cylinderGeometry args={[0.055, 0.055, 0.9, 12]} />
        <meshStandardMaterial color="#1a3157" metalness={0.7} roughness={0.3} />
      </mesh>
    </group>
  );
}

function IdentifierLinks() {
  const geo = useMemo(() => {
    const pts: number[] = [];
    const anchors: [number, number, number][] = [
      [-2.6, 1.4, -1], [2.7, 1.7, -1.2], [-2.9, -0.9, -0.8], [2.9, -0.7, -1],
    ];
    for (let i = 0; i < anchors.length; i++) {
      const a = anchors[i];
      const b = anchors[(i + 1) % anchors.length];
      pts.push(...a, ...b);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pts, 3));
    return g;
  }, []);
  return (
    <lineSegments geometry={geo}>
      <lineBasicMaterial color="#8b7cf6" transparent opacity={0.3} />
    </lineSegments>
  );
}

export default function InvestigationScene() {
  const mobile = useIsMobile();
  const [selected, setSelected] = useState<number>(1);

  const cards = useMemo(
    () =>
      [
        { pos: [-2.6, 1.4, -1] as const, color: '#22d3ee' },
        { pos: [2.7, 1.7, -1.2] as const, color: '#34d399' },
        { pos: [-2.9, -0.9, -0.8] as const, color: '#fbbf24' },
        { pos: [2.9, -0.7, -1] as const, color: '#f87171' },
      ].filter((_, i) => !mobile || i < 2),
    [mobile],
  );

  return (
    <div className="absolute inset-0">
      <Canvas
        camera={{ position: [0, 0, 8.5], fov: 48 }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: true }}
        style={{ position: 'absolute', inset: 0 }}
        onPointerMissed={() => setSelected(-1)}
      >
        <ambientLight intensity={0.35} />
        <spotLight position={[-4, 5, 5]} angle={0.55} penumbra={0.85} intensity={2} color="#38bdf8" />
        <pointLight position={[4, -2, 4]} intensity={0.8} color="#8b7cf6" />
        <InvestigationFile />
        {cards.map((c, i) => (
          <EvidenceCard
            key={i}
            position={c.pos as unknown as [number, number, number]}
            color={c.color}
            selected={selected === i}
            onSelect={() => setSelected(i)}
          />
        ))}
        {!mobile && <IdentifierLinks />}
        <Magnifier />
        <DriftingParticles count={mobile ? 40 : 90} spread={13} color="#8b7cf6" seed={77} speed={0.02} />
      </Canvas>
    </div>
  );
}
