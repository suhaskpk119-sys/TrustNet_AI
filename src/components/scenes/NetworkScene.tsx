import { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { AdditiveBlending, BufferGeometry, Float32BufferAttribute } from 'three';
import type { Group, Mesh } from 'three';
import { DriftingParticles, useIsMobile, prefersReducedMotion } from './shared';

interface Node {
  pos: [number, number, number];
  suspicious: boolean;
  label: string;
}

function makeNodes(count: number): Node[] {
  const nodes: Node[] = [];
  for (let i = 0; i < count; i++) {
    const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
    const th = Math.PI * (1 + Math.sqrt(5)) * i;
    const r = 4 + ((i * 7) % 5) * 0.55;
    nodes.push({
      pos: [r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi) * 0.6, r * Math.sin(phi) * Math.sin(th)],
      suspicious: i % 5 === 0,
      label: `DEMO-CASE-${(i % 9) + 1}`,
    });
  }
  return nodes;
}

function NetworkNode({
  node,
  onSelect,
  selected,
}: {
  node: Node;
  onSelect: (n: Node | null) => void;
  selected: boolean;
}) {
  const ref = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const pulse = selected ? 1.5 + Math.sin(clock.getElapsedTime() * 4) * 0.2 : 1;
    ref.current.scale.setScalar(pulse);
  });
  return (
    <mesh
      ref={ref}
      position={node.pos}
      onPointerDown={(e) => {
        e.stopPropagation();
        onSelect(node);
      }}
      onPointerOver={() => (document.body.style.cursor = 'pointer')}
      onPointerOut={() => (document.body.style.cursor = 'default')}
    >
      <sphereGeometry args={[node.suspicious ? 0.26 : 0.2, 16, 16]} />
      <meshBasicMaterial color={node.suspicious ? '#f87171' : '#38bdf8'} transparent opacity={0.95} />
    </mesh>
  );
}

function Edges({ nodes, dimmed }: { nodes: Node[]; dimmed: boolean }) {
  const geo = useMemo(() => {
    const pts: number[] = [];
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i].pos;
        const b = nodes[j].pos;
        const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
        if (d < 3.2) pts.push(...a, ...b);
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pts, 3));
    return g;
  }, [nodes]);
  return (
    <lineSegments geometry={geo}>
      <lineBasicMaterial color="#22d3ee" transparent opacity={dimmed ? 0.1 : 0.22} />
    </lineSegments>
  );
}

function Stream({ nodes }: { nodes: Node[] }) {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current || prefersReducedMotion()) return;
    const t = (clock.getElapsedTime() * 0.4) % 1;
    ref.current.children.forEach((child, i) => {
      const target = nodes[i % nodes.length];
      child.position.set(
        target.pos[0] * (1 - t),
        target.pos[1] * (1 - t),
        target.pos[2] * (1 - t),
      );
      (child as any).material.opacity = 0.9 * (1 - t);
    });
  });
  return (
    <group ref={ref}>
      {Array.from({ length: 20 }, (_, i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.045, 6, 6]} />
          <meshBasicMaterial color="#67e8f9" transparent opacity={0.7} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

function NetworkWorld({ nodes, selected, setSelected, mobile }: { nodes: Node[]; selected: Node | null; setSelected: (node: Node | null) => void; mobile: boolean }) {
  const group = useRef<Group>(null);
  useFrame((_, delta) => {
    if (group.current && !prefersReducedMotion()) group.current.rotation.y += delta * 0.06;
  });
  return (
    <group ref={group}>
      <Edges nodes={nodes} dimmed={!!selected} />
      {nodes.map((n, i) => (
        <NetworkNode key={i} node={n} selected={selected === n} onSelect={setSelected} />
      ))}
      <Stream nodes={nodes} />
      <DriftingParticles count={mobile ? 40 : 100} spread={20} color="#38bdf8" seed={55} speed={0.012} />
    </group>
  );
}

export default function NetworkScene() {
  const mobile = useIsMobile();
  const nodes = useMemo(() => makeNodes(mobile ? 24 : 40), [mobile]);
  const [selected, setSelected] = useState<Node | null>(null);

  return (
    <div className="absolute inset-0">
      <Canvas
        camera={{ position: [0, 4, 13], fov: 52 }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: true }}
        style={{ position: 'absolute', inset: 0 }}
        onPointerMissed={() => setSelected(null)}
      >
        <ambientLight intensity={0.5} />
        <NetworkWorld nodes={nodes} selected={selected} setSelected={setSelected} mobile={mobile} />
      </Canvas>

      {selected && (
        <div className="absolute top-6 right-6 glass-strong rounded-xl border border-cyan-500/30 px-4 py-3 max-w-[240px] pointer-events-none">
          <p className="text-[10px] uppercase tracking-wider text-slate-500">
            {selected.suspicious ? 'Simulated suspicious identifier' : 'Network entity'}
          </p>
          <p className="text-sm font-semibold text-white mt-0.5">{selected.label}</p>
          <p className="text-xs text-slate-400 mt-1">
            Fictional demonstration node. Not real intelligence.
          </p>
        </div>
      )}
    </div>
  );
}
