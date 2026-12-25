import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { WorldPalette } from "./palette";
import type { NpcLook } from "./npcLooks";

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
  look,
  position,
  faceTo,
  accent,
  boss = false,
  seated = false,
  talking = false,
  reaction,
}: {
  p: WorldPalette;
  look: NpcLook;
  position: V3;
  faceTo?: V3;
  accent?: string;
  boss?: boolean;
  /** Sentado: muslos hacia delante (la silla la pone el decorado). */
  seated?: boolean;
  talking?: boolean;
  reaction?: NpcReaction;
}) {
  const body = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const arm = useRef<THREE.Group>(null);
  const mouth = useRef<THREE.Mesh>(null);
  const smile = useRef<THREE.Mesh>(null);
  const eyes = useRef<THREE.Group>(null);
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
    // Boca: sonrisa en reposo; al hablar se abre y se cierra.
    if (smile.current) smile.current.visible = !talking;
    if (mouth.current) {
      mouth.current.visible = talking;
      mouth.current.scale.y = 0.25 + Math.abs(Math.sin(t * 11) * 0.6 + Math.sin(t * 17) * 0.3);
    }
    if (eyes.current) eyes.current.scale.y = (t + position[0]) % 4.1 < 0.13 ? 0.12 : 1;
    if (arm.current) {
      const wave = active === "wave" ? Math.sin(since * 12) * 0.5 : 0;
      arm.current.rotation.z = active === "wave" ? -2.4 + wave : talking ? -0.25 + Math.sin(t * 3) * 0.15 : -0.12;
    }
  });

  const shirt = accent ?? p.cobalt;
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {/* Piernas y zapatos: quietos, el torso respira encima */}
      {[-0.085, 0.085].map((x) => (
        <group key={x} position={[x, 0, seated ? 0.24 : 0]}>
          {seated && (
            <mesh position={[0, 0.38, -0.12]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <capsuleGeometry args={[0.072, 0.2, 4, 10]} />
              <meshLambertMaterial color="#3b4060" />
            </mesh>
          )}
          <mesh position={[0, 0.2, 0]} castShadow>
            <cylinderGeometry args={[0.075, 0.065, 0.36, 12]} />
            <meshLambertMaterial color="#3b4060" />
          </mesh>
          <mesh position={[0, 0.035, 0.035]} scale={[1, 0.6, 1.5]} castShadow>
            <sphereGeometry args={[0.075, 12, 8]} />
            <meshLambertMaterial color="#2b2430" />
          </mesh>
        </group>
      ))}
      <group ref={body}>
        {/* Torso: más ancho en los hombros */}
        <mesh position={[0, 0.58, 0]} scale={[1, 1, 0.72]} castShadow>
          <cylinderGeometry args={[0.215, 0.165, 0.44, 18]} />
          <meshLambertMaterial color={shirt} />
        </mesh>
        <mesh position={[0, 0.8, 0]} scale={[1, 0.38, 0.72]} castShadow>
          <sphereGeometry args={[0.215, 18, 12]} />
          <meshLambertMaterial color={shirt} />
        </mesh>
        {/* Cuello y camisa */}
        <mesh position={[0, 0.89, 0]}>
          <cylinderGeometry args={[0.062, 0.07, 0.12, 12]} />
          <meshLambertMaterial color={look.skin} />
        </mesh>
        {[-1, 1].map((k) => (
          <mesh key={k} position={[k * 0.05, 0.835, 0.115]} rotation={[-0.5, 0, k * 0.55]}>
            <boxGeometry args={[0.075, 0.05, 0.018]} />
            <meshLambertMaterial color={p.paper} />
          </mesh>
        ))}
        {/* Chapa con el nombre: parece alguien que trabaja ahí */}
        <mesh position={[-0.095, 0.7, 0.147]} rotation={[-0.06, -0.3, 0]}>
          <boxGeometry args={[0.075, 0.032, 0.012]} />
          <meshLambertMaterial color={boss ? p.gold : p.paper} />
        </mesh>
        {/* Brazo derecho (el que saluda y gesticula) */}
        <group ref={arm} position={[0.22, 0.79, 0]}>
          <Arm shirt={shirt} skin={look.skin} side={1} />
        </group>
        <group position={[-0.22, 0.79, 0]} rotation={[0, 0, -0.1]}>
          <Arm shirt={shirt} skin={look.skin} side={-1} />
        </group>
        <group ref={head} position={[0, 1.08, 0]}>
          <mesh scale={[0.94, 1.06, 0.96]} castShadow>
            <sphereGeometry args={[0.175, 24, 18]} />
            <meshLambertMaterial color={look.skin} />
          </mesh>
          {[-1, 1].map((k) => (
            <mesh key={k} position={[k * 0.165, -0.005, 0]} scale={[0.5, 1, 0.8]}>
              <sphereGeometry args={[0.036, 10, 8]} />
              <meshLambertMaterial color={look.skin} />
            </mesh>
          ))}
          <Hair look={look} />
          <group ref={eyes} position={[0, 0.012, 0]}>
            {[-0.062, 0.062].map((x) => (
              <group key={x} position={[x, 0, 0.148]} rotation={[0, x * 4, 0]}>
                <mesh scale={[1, 0.92, 0.4]}>
                  <sphereGeometry args={[0.027, 14, 10]} />
                  <meshBasicMaterial color="#fffdf8" />
                </mesh>
                <mesh position={[0, 0, 0.011]} scale={[1, 1.1, 0.35]}>
                  <sphereGeometry args={[0.0185, 12, 8]} />
                  <meshBasicMaterial color="#2a1d1a" />
                </mesh>
                <mesh position={[0.006, 0.008, 0.017]}>
                  <sphereGeometry args={[0.005, 6, 6]} />
                  <meshBasicMaterial color="#ffffff" />
                </mesh>
              </group>
            ))}
          </group>
          {[-1, 1].map((k) => (
            <mesh key={k} position={[k * 0.063, 0.058, 0.16]} rotation={[-0.25, k * 0.3, -k * 0.1]}>
              <boxGeometry args={[0.052, 0.011, 0.012]} />
              <meshLambertMaterial color={look.hair} />
            </mesh>
          ))}
          {look.glasses && (
            <group position={[0, 0.012, 0.172]}>
              {[-0.062, 0.062].map((x) => (
                <mesh key={x} position={[x, 0, 0]} rotation={[0, x * 3, 0]}>
                  <torusGeometry args={[0.042, 0.005, 6, 24]} />
                  <meshBasicMaterial color="#2b2430" />
                </mesh>
              ))}
              <mesh position={[0, 0.006, 0.006]}>
                <boxGeometry args={[0.042, 0.006, 0.006]} />
                <meshBasicMaterial color="#2b2430" />
              </mesh>
            </group>
          )}
          <mesh position={[0, -0.028, 0.168]} scale={[0.85, 1, 0.9]}>
            <sphereGeometry args={[0.02, 10, 8]} />
            <meshLambertMaterial color={look.skin} />
          </mesh>
          <mesh ref={smile} position={[0, -0.062, 0.152]} rotation={[0.3, 0, Math.PI + 0.35]}>
            <torusGeometry args={[0.04, 0.0065, 6, 16, Math.PI - 0.7]} />
            <meshBasicMaterial color="#8a3440" />
          </mesh>
          <mesh ref={mouth} position={[0, -0.085, 0.15]} visible={false}>
            <sphereGeometry args={[0.026, 14, 10]} />
            <meshBasicMaterial color="#6e2530" />
          </mesh>
          {boss && (
            <mesh position={[0, 0.36, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.13, 0.022, 8, 24]} />
              <meshBasicMaterial color={p.gold} />
            </mesh>
          )}
        </group>
      </group>
    </group>
  );
}

function Arm({ shirt, skin, side }: { shirt: string; skin: string; side: 1 | -1 }) {
  return (
    <group>
      <mesh position={[side * 0.02, -0.13, 0]} castShadow>
        <capsuleGeometry args={[0.052, 0.2, 4, 12]} />
        <meshLambertMaterial color={shirt} />
      </mesh>
      {/* Antebrazo hacia delante: una postura natural, no la de un maniquí */}
      <group position={[side * 0.025, -0.26, 0]} rotation={[-0.75, 0, 0]}>
        <mesh position={[0, -0.09, 0]} castShadow>
          <capsuleGeometry args={[0.043, 0.13, 4, 12]} />
          <meshLambertMaterial color={shirt} />
        </mesh>
        <mesh position={[0, -0.2, 0]} castShadow>
          <sphereGeometry args={[0.048, 12, 10]} />
          <meshLambertMaterial color={skin} />
        </mesh>
      </group>
    </group>
  );
}

function Hair({ look }: { look: NpcLook }) {
  const mat = <meshLambertMaterial color={look.hair} />;
  if (look.style === "bald") {
    return (
      <mesh position={[0, 0.005, -0.03]} rotation={[-1.25, 0, 0]} scale={[1.02, 1, 1.06]}>
        <sphereGeometry args={[0.176, 20, 12, 0, Math.PI * 2, 0, 1.15]} />
        {mat}
      </mesh>
    );
  }
  if (look.style === "curly") {
    const curls: V3[] = [[0, 0.17, 0.05], [-0.1, 0.14, 0.05], [0.1, 0.14, 0.05], [-0.15, 0.07, -0.03], [0.15, 0.07, -0.03], [0, 0.18, -0.06], [-0.1, 0.13, -0.1], [0.1, 0.13, -0.1], [-0.09, 0.02, -0.15], [0.09, 0.02, -0.15], [0, 0.07, -0.16]];
    return (
      <group>
        {curls.map((c, i) => (
          <mesh key={i} position={c} castShadow>
            <sphereGeometry args={[0.072, 10, 8]} />
            {mat}
          </mesh>
        ))}
      </group>
    );
  }
  return (
    <group>
      {/* Casquete inclinado hacia atrás: deja la frente a la vista */}
      <mesh position={[0, 0.02, -0.012]} rotation={[-0.42, 0, 0]} scale={[1, 1.07, 1.03]} castShadow>
        <sphereGeometry args={[0.184, 24, 14, 0, Math.PI * 2, 0, 1.5]} />
        {mat}
      </mesh>
      {look.style === "bun" && (
        <mesh position={[0, 0.2, -0.1]} castShadow>
          <sphereGeometry args={[0.075, 14, 10]} />
          {mat}
        </mesh>
      )}
      {look.style === "long" && (
        <mesh position={[0, -0.075, -0.085]} scale={[1.08, 1.3, 0.62]} castShadow>
          <sphereGeometry args={[0.165, 18, 14]} />
          {mat}
        </mesh>
      )}
    </group>
  );
}
