import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { WorldPalette } from "./palette";

type V3 = [number, number, number];

export interface NpcReaction {
  kind: "yes" | "no" | "wave";
  /** Cambia en cada reacción nueva para volver a dispararla. */
  n: number;
}

/**
 * Un personaje que te habla: respira, mueve la cabeza al hablar, asiente si
 * aciertas, niega si fallas y saluda. Mira hacia `faceTo` (normalmente tú).
 */
export default function Npc({
  p,
  position,
  faceTo,
  accent,
  boss = false,
  talking = false,
  reaction,
}: {
  p: WorldPalette;
  position: V3;
  faceTo?: V3;
  accent?: string;
  boss?: boolean;
  talking?: boolean;
  reaction?: NpcReaction;
}) {
  const body = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const arm = useRef<THREE.Group>(null);
  const mouth = useRef<THREE.Mesh>(null);
  const react = useRef({ n: -1, t0: 0 });
  const rotY = faceTo ? Math.atan2(faceTo[0] - position[0], faceTo[2] - position[2]) : 0;

  useFrame((s) => {
    const t = s.clock.elapsedTime;
    if (reaction && reaction.n !== react.current.n) react.current = { n: reaction.n, t0: t };
    const since = t - react.current.t0;
    const active = reaction && since < 1.1 ? reaction.kind : null;
    if (body.current) body.current.position.y = Math.sin(t * 2.2) * 0.012 + (active === "yes" ? Math.abs(Math.sin(since * 9)) * 0.05 * (1 - since) : 0);
    if (head.current) {
      let rx = talking ? Math.sin(t * 7) * 0.05 : 0;
      let ry = 0;
      if (active === "yes") rx = Math.sin(since * 14) * 0.28 * (1.1 - since);
      if (active === "no") ry = Math.sin(since * 16) * 0.45 * (1.1 - since);
      head.current.rotation.set(rx, ry, 0);
    }
    if (mouth.current) mouth.current.scale.y = talking ? 0.4 + Math.abs(Math.sin(t * 13)) * 1.4 : 0.35;
    if (arm.current) {
      const wave = active === "wave" ? Math.sin(since * 12) * 0.5 : 0;
      arm.current.rotation.z = active === "wave" ? -2.4 + wave : talking ? -0.25 + Math.sin(t * 3) * 0.15 : -0.12;
    }
  });

  const shirt = accent ?? p.cobalt;
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <group ref={body}>
        <mesh position={[0, 0.45, 0]} castShadow>
          <capsuleGeometry args={[0.2, 0.5, 4, 10]} />
          <meshLambertMaterial color={shirt} flatShading />
        </mesh>
        {/* Brazo derecho (el que saluda y gesticula) */}
        <group ref={arm} position={[0.22, 0.72, 0]}>
          <mesh position={[0.04, -0.2, 0]} castShadow>
            <capsuleGeometry args={[0.055, 0.3, 3, 6]} />
            <meshLambertMaterial color={shirt} flatShading />
          </mesh>
        </group>
        <mesh position={[-0.24, 0.52, 0]} rotation={[0, 0, 0.12]} castShadow>
          <capsuleGeometry args={[0.055, 0.3, 3, 6]} />
          <meshLambertMaterial color={shirt} flatShading />
        </mesh>
        <group ref={head} position={[0, 1.02, 0]}>
          <mesh castShadow>
            <icosahedronGeometry args={[0.18, 1]} />
            <meshLambertMaterial color="#f0c39f" flatShading />
          </mesh>
          <mesh position={[0, 0.09, -0.03]} scale={[1.05, 0.62, 1.05]} castShadow>
            <icosahedronGeometry args={[0.18, 1]} />
            <meshLambertMaterial color={p.ink} flatShading />
          </mesh>
          {[-0.065, 0.065].map((x) => (
            <mesh key={x} position={[x, 0.01, 0.165]}>
              <sphereGeometry args={[0.022, 8, 8]} />
              <meshBasicMaterial color="#1a1a2e" />
            </mesh>
          ))}
          <mesh ref={mouth} position={[0, -0.075, 0.165]}>
            <boxGeometry args={[0.06, 0.02, 0.01]} />
            <meshBasicMaterial color="#7a2b3a" />
          </mesh>
          {boss && (
            <mesh position={[0, 0.42, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.16, 0.035, 8, 20]} />
              <meshBasicMaterial color={p.gold} />
            </mesh>
          )}
        </group>
      </group>
    </group>
  );
}
