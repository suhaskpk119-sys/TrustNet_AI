import { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import type { Group, Mesh, Points } from 'three';
import * as THREE from 'three';

const NODE_COUNT = 42;

interface GlobeNode {
  position: [number, number, number];
  size: number;
  speed: number;
}

function fibonacciSphere(i: number, count: number, radius: number): [number, number, number] {
  const golden = Math.PI * (3 - Math.sqrt(5));
  const y = 1 - (i / (count - 1)) * 2;
  const radiusAtY = Math.sqrt(1 - y * y);
  const theta = golden * i;
  return [Math.cos(theta) * radiusAtY * radius, y * radius, Math.sin(theta) * radiusAtY * radius];
}

function NodePoints({ nodes, wireColor }: { nodes: GlobeNode[]; wireColor: string }) {
  const ref = useRef<Points>(null);
  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(nodes.flatMap((n) => n.position), 3),
    );
    return geo;
  }, [nodes]);

  useFrame(({ clock }) => {
    if (ref.current) {
      const mat = ref.current.material as THREE.PointsMaterial;
      mat.opacity = 0.75 + Math.sin(clock.getElapsedTime() * 2) * 0.2;
    }
  });

  return (
    <points ref={ref} geometry={geometry}>
      <pointsMaterial color={wireColor} size={0.09} transparent opacity={0.85} sizeAttenuation />
    </points>
  );
}

function Connections({ nodes }: { nodes: GlobeNode[] }) {
  const geometry = useMemo(() => {
    const points: number[] = [];
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i].position;
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j].position;
        const dist = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
        if (dist < 1.1) {
          points.push(...a, ...b);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    return geo;
  }, [nodes]);

  return (
    <lineSegments geometry={geometry}>
      <lineBasicMaterial color="#22d3ee" transparent opacity={0.16} />
    </lineSegments>
  );
}

function Particles({ count = 300 }: { count?: number }) {
  const ref = useRef<Points>(null);
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 2.4 + Math.random() * 2.4;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      arr[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      arr[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      arr[i * 3 + 2] = r * Math.cos(phi);
    }
    return arr;
  }, [count]);

  useFrame((_, delta) => {
    if (ref.current) {
      ref.current.rotation.y += delta * 0.03;
    }
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#38bdf8" size={0.02} transparent opacity={0.5} sizeAttenuation />
    </points>
  );
}

function Rings() {
  const ring1 = useRef<Mesh>(null);
  const ring2 = useRef<Mesh>(null);

  useFrame(({ clock }) => {
    if (ring1.current) ring1.current.rotation.z = clock.getElapsedTime() * 0.15;
    if (ring2.current) ring2.current.rotation.z = -clock.getElapsedTime() * 0.1;
  });

  return (
    <group>
      <mesh ref={ring1} rotation={[Math.PI / 2.3, 0, 0]}>
        <torusGeometry args={[2.9, 0.012, 8, 128]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.45} />
      </mesh>
      <mesh ref={ring2} rotation={[Math.PI / 1.8, 0.4, 0]}>
        <torusGeometry args={[3.3, 0.008, 8, 128]} />
        <meshBasicMaterial color="#8b7cf6" transparent opacity={0.3} />
      </mesh>
    </group>
  );
}

function GlobeCore({ nodes }: { nodes: GlobeNode[] }) {
  const group = useRef<Group>(null);
  const { size } = useThree();

  useFrame((state, delta) => {
    if (!group.current) return;
    group.current.rotation.y += delta * 0.12;
    const { x, y } = state.pointer;
    group.current.rotation.x += ((y * 0.25) - group.current.rotation.x) * 0.05;
    group.current.rotation.z += ((x * 0.1) - group.current.rotation.z) * 0.05;
  });

  return (
    <group ref={group} scale={size.width < 640 ? 0.75 : 1}>
      {/* Core sphere */}
      <mesh>
        <sphereGeometry args={[1.9, 48, 48]} />
        <meshBasicMaterial color="#050b18" transparent opacity={0.92} />
      </mesh>
      <mesh scale={1.002}>
        <sphereGeometry args={[1.9, 24, 24]} />
        <meshBasicMaterial color="#0e7490" wireframe transparent opacity={0.14} />
      </mesh>
      <mesh>
        <sphereGeometry args={[1.9, 48, 48]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.05} />
      </mesh>
      <NodePoints nodes={nodes} wireColor="#67e8f9" />
      <Connections nodes={nodes} />
      <Rings />
      <Particles />
    </group>
  );
}

export function IntelligenceGlobe() {
  const [reducedMotion, setReducedMotion] = useState(false);

  useMemo(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      setReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }
  }, []);

  const nodes = useMemo<GlobeNode[]>(
    () =>
      Array.from({ length: NODE_COUNT }, (_, i) => {
        const base = fibonacciSphere(i, NODE_COUNT, 1.95);
        return {
          position: base,
          size: Math.random() * 0.5 + 0.5,
          speed: Math.random() * 0.5 + 0.5,
        };
      }),
    [],
  );

  return (
    <div className="w-full h-full" aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0.4, 6.2], fov: 50 }}
        dpr={[1, 1.6]}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        frameloop={reducedMotion ? 'demand' : 'always'}
      >
        <ambientLight intensity={0.4} />
        <GlobeCore nodes={nodes} />
      </Canvas>
    </div>
  );
}
