import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { AdditiveBlending, BufferGeometry, DoubleSide, Float32BufferAttribute, Quaternion, Vector3 } from 'three';
import type { Group, Mesh, Points as ThreePoints } from 'three';
import { DriftingParticles, useIsMobile, prefersReducedMotion } from './shared';

const NODES = 60;

function fib(i: number, count: number, r: number): [number, number, number] {
  const g = Math.PI * (3 - Math.sqrt(5));
  const y = 1 - (i / (count - 1)) * 2;
  const rad = Math.sqrt(1 - y * y);
  const th = g * i;
  return [Math.cos(th) * rad * r, y * r, Math.sin(th) * rad * r];
}

function Earth() {
  const group = useRef<Group>(null);
  const mobile = useIsMobile();
  const reduced = prefersReducedMotion();

  useFrame((state, delta) => {
    if (!group.current) return;
    if (!reduced) group.current.rotation.y += delta * 0.1;
    const { x, y } = state.pointer;
    group.current.rotation.x += (y * 0.2 - group.current.rotation.x) * 0.04;
  });

  const { blue, red } = useMemo(() => {
    const blue: [number, number, number][] = [];
    const red: [number, number, number][] = [];
    for (let i = 0; i < NODES; i++) {
      const p = fib(i, NODES, 2.05);
      if (i % 6 === 0) red.push(p);
      else blue.push(p);
    }
    return { blue, red };
  }, []);

  const bluePositions = useMemo(
    () => new Float32Array(blue.flatMap((p) => p)),
    [blue],
  );

  const connGeo = useMemo(() => {
    const pts: number[] = [];
    for (let i = 0; i < NODES; i++) {
      const a = fib(i, NODES, 2.05);
      for (let j = i + 1; j < NODES; j++) {
        const b = fib(j, NODES, 2.05);
        if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1.0) pts.push(...a, ...b);
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pts, 3));
    return g;
  }, []);

  return (
    <group ref={group} scale={mobile ? 0.72 : 1}>
      <mesh>
        <sphereGeometry args={[2, mobile ? 32 : 56, mobile ? 32 : 56]} />
        <meshBasicMaterial color="#050b18" transparent opacity={0.94} />
      </mesh>
      <mesh>
        <sphereGeometry args={[2.004, 30, 30]} />
        <meshBasicMaterial color="#0e7490" wireframe transparent opacity={0.13} />
      </mesh>
      <mesh>
        <sphereGeometry args={[2.006, 48, 48]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.045} />
      </mesh>

      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[bluePositions, 3]} />
        </bufferGeometry>
        <pointsMaterial color="#38bdf8" size={0.075} transparent opacity={0.9} sizeAttenuation depthWrite={false} blending={AdditiveBlending} />
      </points>

      {red.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.075, 12, 12]} />
          <meshBasicMaterial color="#f87171" />
        </mesh>
      ))}

      {red.slice(0, 5).map((p, i) => (
        <ThreatRing key={`r${i}`} position={p} offset={i * 0.7} />
      ))}

      <lineSegments geometry={connGeo}>
        <lineBasicMaterial color="#22d3ee" transparent opacity={0.13} />
      </lineSegments>

      {!mobile && <MetallicShield />}
      {!mobile && <BrainCore />}

      <OrbitRing tilt={Math.PI / 2.35} speed={0.12} color="#22d3ee" radius={3.1} />
      <OrbitRing tilt={Math.PI / 1.85} speed={-0.08} color="#8b7cf6" radius={3.55} />
      <DriftingParticles count={mobile ? 60 : 160} spread={13} color="#38bdf8" seed={7} speed={0.015} />
    </group>
  );
}

/* Small metallic shield crest floating in front of the globe (protection motif) */
function MetallicShield() {
  const ref = useRef<Group>(null);
  useFrame(({ clock, pointer }) => {
    if (!ref.current || prefersReducedMotion()) return;
    const t = clock.getElapsedTime();
    ref.current.rotation.y = Math.sin(t * 0.35) * 0.3;
    ref.current.rotation.x = pointer.y * -0.08;
    ref.current.position.y = -1.35 + Math.sin(t * 0.7) * 0.045;
  });
  return (
    <group ref={ref} position={[0, -1.35, 1.4]} scale={0.62}>
      <mesh position={[0, 0.1, 0]} scale={[1.15, 1.4, 0.34]}>
        <cylinderGeometry args={[1, 1, 1, 32, 1, false, 0, Math.PI]} />
        <meshStandardMaterial color="#8ea3b8" metalness={0.92} roughness={0.26} side={DoubleSide} />
      </mesh>
      <mesh position={[0, 0.1, 0.004]} scale={[1.0, 1.26, 0.3]}>
        <cylinderGeometry args={[1, 1, 1, 32, 1, false, 0, Math.PI]} />
        <meshStandardMaterial color="#0b1526" metalness={0.6} roughness={0.35} side={DoubleSide} />
      </mesh>
      {/* central lock keyway */}
      <mesh position={[0, 0.2, 0.24]}>
        <cylinderGeometry args={[0.07, 0.07, 0.05, 18]} />
        <meshStandardMaterial color="#22d3ee" metalness={0.4} roughness={0.3} emissive="#0e7490" emissiveIntensity={0.6} />
      </mesh>
    </group>
  );
}

/* Holographic AI brain: neural points inside a translucent glass shell, upper hemisphere */
function BrainCore() {
  const ref = useRef<Group>(null);
  const count = 90;
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
      const th = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = 0.62;
      arr[i * 3] = r * Math.sin(phi) * Math.cos(th);
      arr[i * 3 + 1] = r * Math.cos(phi);
      arr[i * 3 + 2] = r * Math.sin(phi) * Math.sin(th);
    }
    return arr;
  }, []);
  useFrame((_, delta) => {
    if (ref.current && !prefersReducedMotion()) ref.current.rotation.y += delta * 0.3;
  });
  return (
    <group ref={ref} position={[0, 1.45, 0.9]}>
      <mesh>
        <sphereGeometry args={[0.7, 32, 32]} />
        <meshPhysicalMaterial color="#38bdf8" transparent opacity={0.12} roughness={0.15} metalness={0.2} />
      </mesh>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <pointsMaterial color="#7dd3fc" size={0.045} transparent opacity={0.9} sizeAttenuation depthWrite={false} blending={AdditiveBlending} />
      </points>
    </group>
  );
}

function ThreatRing({ position, offset }: { position: [number, number, number]; offset: number }) {
  const ref = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = (clock.getElapsedTime() * 0.6 + offset) % 1;
    ref.current.scale.setScalar(0.5 + t * 2.2);
    (ref.current.material as any).opacity = 0.7 * (1 - t);
  });
  const quat = useMemo(() => {
    const n = new Vector3(...position).normalize();
    return new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), n);
  }, [position]);
  return (
    <mesh ref={ref} position={[position[0] * 1.02, position[1] * 1.02, position[2] * 1.02]} quaternion={quat}>
      <torusGeometry args={[0.3, 0.012, 8, 48]} />
      <meshBasicMaterial color="#f87171" transparent opacity={0.6} />
    </mesh>
  );
}

function OrbitRing({ tilt, speed, color, radius }: { tilt: number; speed: number; color: string; radius: number }) {
  const ref = useRef<Mesh>(null);
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.z += delta * speed;
  });
  return (
    <mesh ref={ref} rotation={[tilt, 0, 0]}>
      <torusGeometry args={[radius, 0.01, 8, 128]} />
      <meshBasicMaterial color={color} transparent opacity={0.35} />
    </mesh>
  );
}

export default function HomeScene() {
  return (
    <Canvas
      camera={{ position: [0, 0.6, 7], fov: 48 }}
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      style={{ position: 'absolute', inset: 0 }}
    >
      <ambientLight intensity={0.35} />
      <spotLight position={[-4, 6, 5]} angle={0.55} penumbra={0.85} intensity={1.8} color="#38bdf8" />
      <pointLight position={[4, -2, 4]} intensity={0.7} color="#8b7cf6" />
      <Earth />
    </Canvas>
  );
}
