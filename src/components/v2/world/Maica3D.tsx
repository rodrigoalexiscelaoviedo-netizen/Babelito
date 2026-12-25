import { useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { MAICA_COLORS } from "../../../lib/maicaColors";

export type Maica3DMood = "happy" | "sleeping" | "celebrating";

interface Props {
  mood?: Maica3DMood;
  position?: [number, number, number];
  rotationY?: number;
  scale?: number;
  /** Cambia cada vez que tiene que dar un salto de alegría (un número que sube). */
  hopSignal?: number;
  onTap?: () => void;
  still?: boolean;
}

/**
 * Maica en 3D, hecha con formas simples para que pese poco: respira, parpadea,
 * mueve la cola y salta cuando algo sale bien. Tocarla la hace girar.
 */
export default function Maica3D({ mood = "happy", position = [0, 0, 0], rotationY = 0, scale = 1, hopSignal = 0, onTap, still }: Props) {
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const tail = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Group>(null);
  const hop = useRef({ t: 1, spin: 0, last: hopSignal });

  const mats = useMemo(
    () => ({
      fur: new THREE.MeshLambertMaterial({ color: MAICA_COLORS.fur, flatShading: true }),
      stripe: new THREE.MeshLambertMaterial({ color: MAICA_COLORS.stripe, flatShading: true }),
      belly: new THREE.MeshLambertMaterial({ color: MAICA_COLORS.cream, flatShading: true }),
      eye: new THREE.MeshBasicMaterial({ color: MAICA_COLORS.eye }),
      pupil: new THREE.MeshBasicMaterial({ color: MAICA_COLORS.pupil }),
      pink: new THREE.MeshBasicMaterial({ color: MAICA_COLORS.nose }),
      ear: new THREE.MeshBasicMaterial({ color: MAICA_COLORS.ear }),
    }),
    []
  );

  const tailGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.12, -0.26),
      new THREE.Vector3(0.05, 0.2, -0.48),
      new THREE.Vector3(0.12, 0.5, -0.52),
      new THREE.Vector3(0.18, 0.7, -0.4),
    ]);
    return new THREE.TubeGeometry(curve, 16, 0.055, 6, false);
  }, []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const h = hop.current;
    if (hopSignal !== h.last) {
      h.last = hopSignal;
      h.t = 0;
    }
    if (mood === "celebrating" && h.t >= 1 && !still) h.t = 0;
    if (h.t < 1) h.t = Math.min(1, h.t + delta * 1.6);
    if (h.spin > 0) h.spin = Math.max(0, h.spin - delta * 7);
    const jump = h.t < 1 ? Math.sin(h.t * Math.PI) * 0.45 : 0;
    const squash = h.t < 0.12 ? 1 - h.t * 2 : h.t > 0.88 ? 1 - (1 - h.t) * 2 : 1;
    if (root.current) {
      root.current.position.y = position[1] + jump;
      root.current.rotation.y = rotationY + h.spin;
    }
    const breathe = still ? 0 : Math.sin(t * (mood === "sleeping" ? 1.2 : 2.2)) * 0.025;
    if (body.current) body.current.scale.set(1 + breathe * 0.6, (1 + breathe) * squash, 1 + breathe * 0.6);
    if (head.current) {
      head.current.rotation.z = still ? 0 : Math.sin(t * 0.9) * (mood === "sleeping" ? 0.02 : 0.08);
      head.current.position.y = mood === "sleeping" ? 0.62 : 0.7;
      head.current.rotation.x = mood === "sleeping" ? 0.35 : 0;
    }
    if (tail.current) tail.current.rotation.z = still ? 0 : Math.sin(t * (mood === "celebrating" ? 7 : 2.4)) * 0.35;
    if (eyes.current) {
      const blink = mood === "sleeping" ? 0.12 : (t % 3.6) < 0.12 ? 0.15 : 1;
      eyes.current.scale.y = blink;
    }
  });

  const handle = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    hop.current.t = 0;
    hop.current.spin = Math.PI * 2;
    onTap?.();
  };

  return (
    <group ref={root} position={position} rotation={[0, rotationY, 0]} scale={scale} onClick={handle}>
      <mesh position={[0.06, 0.012, 0.02]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.36, 20]} />
        <meshBasicMaterial color="#000" transparent opacity={0.16} depthWrite={false} />
      </mesh>
      <group ref={body}>
        <mesh material={mats.fur} position={[0, 0.3, 0]} scale={[1, 0.95, 1.1]} castShadow>
          <icosahedronGeometry args={[0.3, 1]} />
        </mesh>
        <mesh material={mats.belly} position={[0, 0.28, 0.18]} scale={[0.7, 0.75, 0.5]}>
          <icosahedronGeometry args={[0.24, 1]} />
        </mesh>
        {/* Rayas del lomo */}
        {[-0.16, 0, 0.16].map((z) => (
          <mesh key={z} material={mats.stripe} position={[0, 0.31, z - 0.05]} rotation={[0, 0, 0.35]} scale={[1, 0.97, 1]}>
            <torusGeometry args={[Math.sqrt(0.0885 - z * z * 0.75), 0.018, 5, 18, Math.PI * 0.78]} />
          </mesh>
        ))}
        <mesh material={mats.belly} position={[-0.13, 0.06, 0.2]} castShadow>
          <icosahedronGeometry args={[0.09, 0]} />
        </mesh>
        <mesh material={mats.belly} position={[0.13, 0.06, 0.2]} castShadow>
          <icosahedronGeometry args={[0.09, 0]} />
        </mesh>
      </group>
      <group ref={tail}>
        <mesh geometry={tailGeo} material={mats.fur} castShadow />
        <mesh material={mats.stripe} position={[0.18, 0.7, -0.4]}>
          <icosahedronGeometry args={[0.065, 1]} />
        </mesh>
      </group>
      <group ref={head} position={[0, 0.7, 0.04]}>
        <mesh material={mats.fur} castShadow>
          <icosahedronGeometry args={[0.25, 1]} />
        </mesh>
        {/* Hocico claro y las tres rayas de la frente */}
        <mesh material={mats.belly} position={[0, -0.075, 0.17]} scale={[1.15, 0.75, 0.75]}>
          <icosahedronGeometry args={[0.1, 1]} />
        </mesh>
        {[-0.07, 0, 0.07].map((x) => (
          <mesh key={x} material={mats.stripe} position={[x, 0.175, 0.165]} rotation={[-0.75, 0, x * 2]}>
            <boxGeometry args={[0.024, x === 0 ? 0.11 : 0.08, 0.02]} />
          </mesh>
        ))}
        <mesh material={mats.fur} position={[-0.14, 0.22, 0]} rotation={[0, 0, 0.35]} castShadow>
          <coneGeometry args={[0.085, 0.2, 4]} />
        </mesh>
        <mesh material={mats.fur} position={[0.14, 0.22, 0]} rotation={[0, 0, -0.35]} castShadow>
          <coneGeometry args={[0.085, 0.2, 4]} />
        </mesh>
        <mesh material={mats.ear} position={[-0.135, 0.2, 0.035]} rotation={[0, 0, 0.35]} scale={[0.55, 0.6, 0.4]}>
          <coneGeometry args={[0.085, 0.2, 4]} />
        </mesh>
        <mesh material={mats.ear} position={[0.135, 0.2, 0.035]} rotation={[0, 0, -0.35]} scale={[0.55, 0.6, 0.4]}>
          <coneGeometry args={[0.085, 0.2, 4]} />
        </mesh>
        <group ref={eyes} position={[0, 0.02, 0.2]}>
          <mesh material={mats.eye} position={[-0.085, 0, 0]} scale={[1, 1.25, 0.6]}>
            <sphereGeometry args={[0.052, 12, 10]} />
          </mesh>
          <mesh material={mats.eye} position={[0.085, 0, 0]} scale={[1, 1.25, 0.6]}>
            <sphereGeometry args={[0.052, 12, 10]} />
          </mesh>
          <mesh material={mats.pupil} position={[-0.085, 0, 0.03]} scale={[0.45, 1.1, 0.4]}>
            <sphereGeometry args={[0.04, 10, 8]} />
          </mesh>
          <mesh material={mats.pupil} position={[0.085, 0, 0.03]} scale={[0.45, 1.1, 0.4]}>
            <sphereGeometry args={[0.04, 10, 8]} />
          </mesh>
        </group>
        <mesh material={mats.pink} position={[0, -0.05, 0.235]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.025, 0.03, 3]} />
        </mesh>
      </group>
    </group>
  );
}
