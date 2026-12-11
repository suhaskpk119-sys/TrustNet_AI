import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { BufferGeometry, Float32BufferAttribute } from 'three';
import type { Group, Mesh } from 'three';
import { DriftingParticles, useIsMobile, prefersReducedMotion } from './shared';

function DatabaseCore() {
  const ref = useRef<Group>(null);
  const mobile = useIsMobile();
  useFrame((_, delta) => {
    if (ref.current && !prefersReducedMotion()) ref.current.rotation.y += delta * 0.12;
  });
  const nodes = useMemo(() => Array.from({ length: mobile ? 14 : 24 }, (_, i) => {
    const a = (i / (mobile ? 14 : 24)) * Math.PI * 2;
    const r = 3.1 + (i % 3) * 0.35;
    return { position: [Math.cos(a) * r, Math.sin(a * 2) * 0.6, Math.sin(a) * r] as [number, number, number], red: i % 6 === 0 };
  }), [mobile]);
  const edges = useMemo(() => {
    const points: number[] = [];
    nodes.forEach((node, i) => {
      const next = nodes[(i + 1) % nodes.length];
      points.push(...node.position, ...next.position);
      if (i % 2 === 0) points.push(...node.position, 0, 0, 0);
    });
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
    return geometry;
  }, [nodes]);
  return (
    <group ref={ref}>
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[1.6, 1.6, 1.8, 48]} />
        <meshStandardMaterial color="#081226" metalness={0.8} roughness={0.25} emissive="#0e7490" emissiveIntensity={0.25} />
      </mesh>
      {[-0.6, 0, 0.6].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.62, 0.025, 10, 64]} />
          <meshBasicMaterial color="#22d3ee" transparent opacity={0.65} />
        </mesh>
      ))}
      {nodes.map((node, i) => (
        <mesh key={i} position={node.position}>
          <sphereGeometry args={[node.red ? 0.17 : 0.12, 12, 12]} />
          <meshBasicMaterial color={node.red ? '#f87171' : '#38bdf8'} />
        </mesh>
      ))}
      <lineSegments geometry={edges}>
        <lineBasicMaterial color="#22d3ee" transparent opacity={0.22} />
      </lineSegments>
      <OrbitRing radius={2.3} color="#8b7cf6" speed={0.18} />
    </group>
  );
}

function OrbitRing({ radius, color, speed }: { radius: number; color: string; speed: number }) {
  const ref = useRef<Mesh>(null);
  useFrame((_, delta) => { if (ref.current) ref.current.rotation.z += delta * speed; });
  return <mesh ref={ref} rotation={[Math.PI / 2.1, 0, 0]}><torusGeometry args={[radius, 0.012, 8, 96]} /><meshBasicMaterial color={color} transparent opacity={0.4} /></mesh>;
}

export default function DatabaseScene() {
  const mobile = useIsMobile();
  return (
    <Canvas camera={{ position: [0, 1, 8], fov: 48 }} dpr={[1, 1.5]} gl={{ antialias: true, alpha: true }} style={{ position: 'absolute', inset: 0 }}>
      <color attach="background" args={['#05070d']} />
      <fog attach="fog" args={['#05070d', 8, 17]} />
      <ambientLight intensity={0.4} />
      <spotLight position={[5, 6, 4]} angle={0.5} penumbra={0.8} intensity={2} color="#38bdf8" />
      <pointLight position={[-4, -2, 3]} intensity={0.8} color="#8b7cf6" />
      <DatabaseCore />
      <DriftingParticles count={mobile ? 45 : 110} spread={15} color="#38bdf8" seed={111} speed={0.012} />
    </Canvas>
  );
}
