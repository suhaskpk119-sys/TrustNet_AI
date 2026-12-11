import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Orbit, RotateCw, Search, X } from 'lucide-react';
import * as THREE from 'three';
import type { GraphData, GraphNode } from '@/lib/types';
import type { Group, Mesh, Points as ThreePoints } from 'three';

const TYPE_COLORS: Record<string, string> = {
  incident: '#38bdf8',
  upi: '#22d3ee',
  phone: '#8b7cf6',
  url: '#fb923c',
  email: '#34d399',
  other: '#94a3b8',
};

const TYPE_LABELS: Record<string, string> = {
  incident: 'Incident',
  upi: 'UPI ID',
  phone: 'Phone',
  url: 'Website URL',
  email: 'Email',
  other: 'Other',
};

interface SceneProps {
  data: GraphData;
  selectedId: string | null;
  onSelect: (node: GraphNode | null) => void;
  highlighted: Set<string>;
  animate: boolean;
}

interface Layout {
  positions: Map<string, THREE.Vector3>;
}

function computeLayout(data: GraphData): Layout {
  const positions = new Map<string, THREE.Vector3>();
  const incidents = data.nodes.filter((n) => n.kind === 'incident');
  const identifiers = data.nodes.filter((n) => n.kind === 'identifier');

  const incidentRadius = 4.5;
  incidents.forEach((n, i) => {
    const phi = Math.acos(1 - (2 * (i + 0.5)) / Math.max(1, incidents.length));
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    positions.set(
      n.id,
      new THREE.Vector3(
        incidentRadius * Math.sin(phi) * Math.cos(theta),
        incidentRadius * Math.cos(phi) * 0.55,
        incidentRadius * Math.sin(phi) * Math.sin(theta),
      ),
    );
  });

  const identifierRadius = 7.5;
  identifiers.forEach((n, i) => {
    const phi = Math.acos(1 - (2 * (i + 0.5)) / Math.max(1, identifiers.length));
    const theta = Math.PI * (1 + Math.sqrt(5)) * (i + 0.7);
    positions.set(
      n.id,
      new THREE.Vector3(
        identifierRadius * Math.sin(phi) * Math.cos(theta),
        identifierRadius * Math.cos(phi) * 0.7,
        identifierRadius * Math.sin(phi) * Math.sin(theta),
      ),
    );
  });

  return { positions };
}

function NodeSphere({
  node,
  position,
  selected,
  dimmed,
  onSelect,
}: {
  node: GraphNode;
  position: THREE.Vector3;
  selected: boolean;
  dimmed: boolean;
  onSelect: () => void;
}) {
  const mesh = useRef<Mesh>(null);
  const color = TYPE_COLORS[node.subtype] ?? '#94a3b8';
  const isIncident = node.kind === 'incident';
  const size = isIncident ? 0.34 : 0.24;

  useFrame(({ clock }) => {
    if (mesh.current) {
      const pulse = selected ? 1.35 + Math.sin(clock.getElapsedTime() * 4) * 0.15 : 1;
      mesh.current.scale.setScalar(pulse);
    }
  });

  return (
    <mesh
      ref={mesh}
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      <sphereGeometry args={[size, 20, 20]} />
      <meshBasicMaterial color={color} transparent opacity={dimmed ? 0.15 : 0.95} />
      {selected && (
        <mesh scale={1.6}>
          <sphereGeometry args={[size, 16, 16]} />
          <meshBasicMaterial color={color} transparent opacity={0.25} />
        </mesh>
      )}
    </mesh>
  );
}

function EdgeLines({ data, layout, highlighted, dimNonHighlighted }: {
  data: GraphData;
  layout: Layout;
  highlighted: Set<string>;
  dimNonHighlighted: boolean;
}) {
  const geometry = useMemo(() => {
    const points: number[] = [];
    const colors: number[] = [];
    const c1 = new THREE.Color('#22d3ee');
    const c2 = new THREE.Color('#8b7cf6');
    for (const edge of data.edges) {
      const a = layout.positions.get(edge.source);
      const b = layout.positions.get(edge.target);
      if (!a || !b) continue;
      points.push(a.x, a.y, a.z, b.x, b.y, b.z);
      const c = edge.kind === 'co-occurrence' ? c2 : c1;
      colors.push(c.r, c.g, c.b, c.r, c.g, c.b);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    return geo;
  }, [data, layout]);

  return (
    <lineSegments geometry={geometry}>
      <lineBasicMaterial vertexColors transparent opacity={dimNonHighlighted ? 0.06 : 0.35} />
    </lineSegments>
  );
}

function Scene({ data, selectedId, onSelect, highlighted, animate }: SceneProps) {
  const layout = useMemo(() => computeLayout(data), [data]);
  const group = useRef<Group>(null);

  useFrame((_, delta) => {
    if (group.current && animate) group.current.rotation.y += delta * 0.05;
  });

  const anyHighlight = highlighted.size > 0;

  return (
    <>
      <OrbitControls enablePan enableZoom makeDefault minDistance={4} maxDistance={30} />
      <ambientLight intensity={0.5} />
      <group ref={group}>
        <EdgeLines data={data} layout={layout} highlighted={highlighted} dimNonHighlighted={anyHighlight} />
        {data.nodes.map((node) => {
          const position = layout.positions.get(node.id);
          if (!position) return null;
          const connected = highlighted.has(node.id);
          const dimmed = anyHighlight && !connected;
          return (
            <NodeSphere
              key={node.id}
              node={node}
              position={position}
              selected={selectedId === node.id}
              dimmed={dimmed}
              onSelect={() => onSelect(node)}
            />
          );
        })}
      </group>
    </>
  );
}

interface GraphCanvasProps {
  data: GraphData;
}

export function FraudGraph({ data }: GraphCanvasProps) {
  const [selected, setSelected] = useState<GraphNode | null>(null);
  const [neighbors, setNeighbors] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [animate, setAnimate] = useState(false);

  const filteredData = useMemo<GraphData>(() => {
    if (filter === 'all' && !search) return data;
    const searchLower = search.toLowerCase();
    const keep = new Set<string>();
    for (const node of data.nodes) {
      if (filter !== 'all' && node.kind === 'identifier' && node.subtype !== filter) continue;
      if (search && !node.label.toLowerCase().includes(searchLower)) continue;
      keep.add(node.id);
    }
    const nodes = data.nodes.filter((n) => keep.has(n.id));
    const nodeIds = new Set(nodes.map((n) => n.id));
    const edges = data.edges.filter((e) => nodeIds.has(e.source) && nodeIds.has(e.target));
    return { nodes, edges };
  }, [data, filter, search]);

  const handleSelect = (node: GraphNode | null) => {
    setSelected(node);
    if (!node) {
      setNeighbors(new Set());
      return;
    }
    const connected = new Set<string>([node.id]);
    for (const e of data.edges) {
      if (e.source === node.id) connected.add(e.target);
      if (e.target === node.id) connected.add(e.source);
    }
    setNeighbors(connected);
  };

  const nodeCount = filteredData.nodes.length;
  const edgeCount = filteredData.edges.length;

  return (
    <div className="grid lg:grid-cols-[1fr_320px] gap-4 h-[70vh] min-h-[480px]">
      <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-navy-950/80">
        {nodeCount === 0 ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-8">
            <Orbit size={40} className="text-slate-600 mb-4" />
            <p className="text-slate-300 font-medium">No nodes to display</p>
            <p className="text-sm text-slate-500 mt-1 max-w-xs">
              Register incidents with identifiers to build the intelligence network, or clear the current filter.
            </p>
          </div>
        ) : (
          <Canvas camera={{ position: [0, 6, 16], fov: 55 }} dpr={[1, 1.6]} gl={{ antialias: true, alpha: true }}>
            <Scene data={filteredData} selectedId={selected?.id ?? null} onSelect={handleSelect} highlighted={neighbors} animate={animate} />
          </Canvas>
        )}

        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 max-w-[70%]">
          {['all', 'upi', 'phone', 'url', 'email', 'other'].map((t) => (
            <button
              key={t}
              onClick={() => setFilter(t)}
              className={`chip transition-colors ${
                filter === t
                  ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
                  : 'bg-navy-900/70 border-white/10 text-slate-400 hover:text-slate-200'
              }`}
            >
              {t === 'all' ? 'All types' : TYPE_LABELS[t]}
            </button>
          ))}
        </div>

        <div className="absolute bottom-3 left-3 flex items-center gap-2">
          <button
            onClick={() => setAnimate((a) => !a)}
            className="glass-strong rounded-lg px-3 py-2 text-xs text-slate-300 flex items-center gap-1.5 hover:text-white"
          >
            {animate ? <X size={12} /> : <RotateCw size={12} />} {animate ? 'Stop rotation' : 'Auto-rotate'}
          </button>
          {selected && (
            <button
              onClick={() => handleSelect(null)}
              className="glass-strong rounded-lg px-3 py-2 text-xs text-slate-300 hover:text-white"
            >
              Clear selection
            </button>
          )}
        </div>

        <div className="absolute bottom-3 right-3 glass-strong rounded-lg px-3 py-2 text-xs text-slate-400">
          {nodeCount} nodes - {edgeCount} connections
        </div>
      </div>

      <aside className="flex flex-col gap-4 min-h-0">
        <div className="card p-4">
          <label className="label" htmlFor="graph-search">
            Search nodes
          </label>
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              id="graph-search"
              className="input pl-9"
              placeholder="Search label..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="card p-4 flex-1 min-h-0 overflow-y-auto">
          {selected ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="chip" style={{ borderColor: `${TYPE_COLORS[selected.subtype]}55`, color: TYPE_COLORS[selected.subtype] }}>
                    {selected.kind === 'incident' ? 'Incident node' : `${TYPE_LABELS[selected.subtype]} node`}
                  </span>
                  <h3 className="mt-2 text-sm font-semibold text-white break-all">{selected.label}</h3>
                </div>
                <button onClick={() => handleSelect(null)} className="text-slate-500 hover:text-white" aria-label="Close details">
                  <X size={16} />
                </button>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-slate-500 mb-1">Node ID</p>
                <p className="text-xs font-mono text-slate-400 break-all">{selected.id}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-slate-500 mb-1">Connection count</p>
                <p className="text-sm text-slate-200">{neighbors.size - 1} direct connection(s)</p>
              </div>
              {selected.kind === 'identifier' && (
                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-500 mb-1">Linked incidents</p>
                  <ul className="space-y-1">
                    {data.edges
                      .filter((e) => e.kind === 'incident-identifier' && (e.source === selected.id || e.target === selected.id))
                      .map((e, i) => {
                        const incidentNode = data.nodes.find((n) => n.id === (e.source === selected.id ? e.source : e.target) && n.kind === 'incident')
                          ?? data.nodes.find((n) => n.id === (e.source === selected.id ? e.target : e.source));
                        return (
                          <li key={i} className="text-sm text-slate-300">
                            {incidentNode?.label ?? 'Linked incident'}
                          </li>
                        );
                      })}
                  </ul>
                  <p className="mt-2 text-xs text-slate-500">
                    A shared identifier connection only indicates a match in available records. It does not establish identity, coordination or guilt.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8">
              <Orbit size={28} className="text-slate-600 mx-auto mb-3" />
              <p className="text-sm text-slate-400">Select a node to inspect its details</p>
              <p className="text-xs text-slate-500 mt-2">Drag to rotate - scroll to zoom - right-drag to pan</p>
            </div>
          )}
        </div>

        <div className="card p-4">
          <p className="text-xs uppercase tracking-wider text-slate-500 mb-2">Legend</p>
          <ul className="grid grid-cols-2 gap-1.5">
            {Object.entries(TYPE_COLORS).map(([type, color]) => (
              <li key={type} className="flex items-center gap-2 text-xs text-slate-400">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: color, boxShadow: `0 0 6px ${color}` }} />
                {TYPE_LABELS[type]}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
