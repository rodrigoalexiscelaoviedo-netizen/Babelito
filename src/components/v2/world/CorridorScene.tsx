import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import Maica3D from "./Maica3D";
import Burst from "./Burst";
import { PALETTES, type WorldPalette } from "./palette";
import { prefersReducedMotion, useWorldTheme } from "./useWorldTheme";

/** Separación entre puertas a lo largo del pasillo. */
const GAP = 3.2;
const doorZ = (i: number) => -GAP * (i + 1);

export type DoorResult = "right" | "wrong" | null;

interface Props {
  /** Puertas en total (crece si hay segundas oportunidades). */
  total: number;
  /** Puerta delante de la que estás. */
  pos: number;
  /** Cómo fue cada puerta ya respondida. */
  results: DoorResult[];
  /** Puertas que son segunda oportunidad (se pintan doradas). */
  retries: boolean[];
  /** Respuesta de la puerta actual, antes de pasar. */
  answered: { correct: boolean } | null;
  label: string;
}

function Rig({ pos }: { pos: number }) {
  const get = useThree((s) => s.get);
  const z = useRef(doorZ(pos) + 3.0);
  const reduced = prefersReducedMotion();
  useFrame((st, dt) => {
    const cam = get().camera as THREE.PerspectiveCamera;
    const aspect = st.size.width / Math.max(1, st.size.height);
    const target = doorZ(pos) + 3.0;
    const k = reduced ? 1 : 1 - Math.exp(-dt * 2.2);
    const before = z.current;
    z.current += (target - z.current) * k;
    // Al caminar, un leve balanceo de la cabeza.
    const walking = Math.abs(target - before) > 0.02 && !reduced;
    const bob = walking ? Math.sin(st.clock.elapsedTime * 9) * 0.025 : 0;
    cam.position.set(0, 1.25 + bob, z.current);
    cam.fov = aspect < 0.8 ? 72 : 56;
    cam.near = 0.05;
    cam.far = 60;
    cam.updateProjectionMatrix();
    // Mira un poco hacia abajo: la puerta queda en la mitad de arriba, libre del panel.
    cam.lookAt(0, 0.55, z.current - 4);
  });
  return null;
}

function plaque(n: number, bg: string, fg: string) {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const g = c.getContext("2d");
  if (g) {
    g.fillStyle = bg;
    g.beginPath();
    g.arc(64, 64, 60, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = fg;
    g.font = "800 64px Unbounded, Figtree, system-ui, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(String(n), 64, 70);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function Door({ p, i, open, result, retry, shake }: { p: WorldPalette; i: number; open: boolean; result: DoorResult; retry: boolean; shake: number }) {
  const leaf = useRef<THREE.Group>(null);
  const root = useRef<THREE.Group>(null);
  const angle = useRef(open ? -1.75 : 0);
  const shakeT = useRef(0);
  const reduced = prefersReducedMotion();
  const tex = useMemo(() => plaque(i + 1, p.paper, p.ink), [i, p.paper, p.ink]);
  useEffect(() => () => tex.dispose(), [tex]);
  useEffect(() => {
    if (shake) shakeT.current = 0.5;
  }, [shake]);

  useFrame((_, dt) => {
    const target = open ? -1.75 : 0;
    angle.current += (target - angle.current) * (reduced ? 1 : Math.min(1, dt * 4));
    if (leaf.current) leaf.current.rotation.y = angle.current;
    if (root.current) {
      shakeT.current = Math.max(0, shakeT.current - dt);
      root.current.position.x = reduced ? 0 : Math.sin(shakeT.current * 60) * shakeT.current * 0.08;
    }
  });

  const tint = result === "right" ? p.mint : result === "wrong" ? p.rose : retry ? p.gold : p.cobalt;
  const z = doorZ(i);
  return (
    <group position={[0, 0, z]}>
      {/* Marco y pared de la puerta */}
      <mesh position={[-0.95, 1.2, 0]}>
        <boxGeometry args={[0.9, 2.4, 0.2]} />
        <meshLambertMaterial color={p.wall} />
      </mesh>
      <mesh position={[0.95, 1.2, 0]}>
        <boxGeometry args={[0.9, 2.4, 0.2]} />
        <meshLambertMaterial color={p.wall} />
      </mesh>
      <mesh position={[0, 2.25, 0]}>
        <boxGeometry args={[1.0, 0.3, 0.2]} />
        <meshLambertMaterial color={p.wall} />
      </mesh>
      <mesh position={[0, 2.1, 0.06]}>
        <boxGeometry args={[1.12, 0.08, 0.14]} />
        <meshLambertMaterial color={tint} emissive={tint} emissiveIntensity={0.25} />
      </mesh>
      <group ref={root}>
        {/* La hoja gira sobre la bisagra izquierda */}
        <group ref={leaf} position={[-0.5, 0, 0]}>
          <mesh position={[0.5, 1.0, 0]}>
            <boxGeometry args={[0.98, 1.98, 0.07]} />
            <meshLambertMaterial color={tint} />
          </mesh>
          <mesh position={[0.5, 1.45, 0.045]}>
            <planeGeometry args={[0.34, 0.34]} />
            <meshBasicMaterial map={tex} transparent />
          </mesh>
          <mesh position={[0.86, 0.95, 0.07]}>
            <sphereGeometry args={[0.045, 10, 10]} />
            <meshLambertMaterial color={p.goldLight} />
          </mesh>
        </group>
      </group>
      {/* Apliques en las paredes, a mitad de camino */}
      {[-1.36, 1.36].map((x) => (
        <mesh key={x} position={[x, 1.6, 1.6]}>
          <boxGeometry args={[0.06, 0.32, 0.18]} />
          <meshBasicMaterial color={p.goldLight} />
        </mesh>
      ))}
      {/* Luz del techo delante de cada puerta */}
      <mesh position={[0, 2.38, 1.4]}>
        <boxGeometry args={[0.6, 0.04, 0.6]} />
        <meshBasicMaterial color={p.goldLight} />
      </mesh>
    </group>
  );
}

/**
 * El repaso como pasillo: cada palabra pendiente es una puerta. Respondes
 * delante de ella; si aciertas se abre y caminas a la siguiente. Las de
 * segunda oportunidad aparecen al fondo, en dorado.
 */
export default function CorridorScene({ total, pos, results, retries, answered, label }: Props) {
  const theme = useWorldTheme();
  const p = PALETTES[theme];
  const reduced = prefersReducedMotion();
  const [hidden, setHidden] = useState(() => typeof document !== "undefined" && document.hidden);
  useEffect(() => {
    const on = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, []);
  const [shake, setShake] = useState(0);
  const [burst, setBurst] = useState(0);
  const prev = useRef(answered);
  useEffect(() => {
    if (answered && !prev.current) {
      const id = window.setTimeout(() => (answered.correct ? setBurst((b) => b + 1) : setShake((s) => s + 1)), 0);
      prev.current = answered;
      return () => window.clearTimeout(id);
    }
    prev.current = answered;
  }, [answered]);

  // Solo se dibujan las puertas cercanas.
  const from = Math.max(0, pos - 1);
  const to = Math.min(total - 1, pos + 4);
  const len = GAP * (total + 2);
  const endZ = doorZ(total) + 0.6;

  return (
    <div role="img" aria-label={label} className="absolute inset-0">
      <Canvas dpr={[1, 1.5]} frameloop={hidden ? "never" : reduced ? "demand" : "always"} gl={{ antialias: true, alpha: true, powerPreference: "low-power" }} camera={{ position: [0, 1.25, 2], fov: 70 }}>
        <Rig pos={Math.min(pos, total)} />
        <fog attach="fog" args={[p.wall, 6, 17]} />
        <hemisphereLight args={[p.hemiSky, p.hemiGround, p.hemi + 0.25]} />
        <directionalLight position={[2, 6, 4]} intensity={p.sunIntensity * 0.6} color={p.sun} />
        {/* Suelo, techo y paredes del pasillo */}
        <group position={[0, 0, -len / 2 + 2]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[2.8, len + 6]} />
            <meshLambertMaterial color={p.floor} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
            <planeGeometry args={[0.9, len + 6]} />
            <meshLambertMaterial color={p.cobaltLight} transparent opacity={0.35} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 2.4, 0]}>
            <planeGeometry args={[2.8, len + 6]} />
            <meshBasicMaterial color={p.wall} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[-1.4, 1.2, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[len + 6, 2.4]} />
            <meshLambertMaterial color={p.wallSide} />
          </mesh>
          <mesh position={[1.4, 1.2, 0]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[len + 6, 2.4]} />
            <meshLambertMaterial color={p.wallSide} />
          </mesh>
          {/* Zócalos con el color de la marca: dan sensación de profundidad */}
          <mesh position={[-1.38, 0.08, 0]}>
            <boxGeometry args={[0.04, 0.16, len + 6]} />
            <meshLambertMaterial color={p.cobalt} />
          </mesh>
          <mesh position={[1.38, 0.08, 0]}>
            <boxGeometry args={[0.04, 0.16, len + 6]} />
            <meshLambertMaterial color={p.cobalt} />
          </mesh>
        </group>

        {Array.from({ length: to - from + 1 }, (_, k) => from + k).map((i) => (
          <Door
            key={i}
            p={p}
            i={i}
            open={i < pos || (i === pos && !!answered?.correct)}
            result={results[i] ?? (i === pos && answered ? (answered.correct ? "right" : "wrong") : null)}
            retry={!!retries[i]}
            shake={i === pos ? shake : 0}
          />
        ))}

        {/* Al final del pasillo te espera Maica */}
        {pos >= total - 2 && <Maica3D palette={p} position={[0, 0, endZ]} rotationY={0} scale={1.4} mood={pos >= total ? "celebrating" : "happy"} hopSignal={burst} />}
        {burst > 0 && <Burst key={burst} at={[0, 1.4, doorZ(Math.max(0, pos)) + 0.4]} colors={[p.gold, p.mint, p.cobaltLight, p.rose]} onDone={() => undefined} />}
      </Canvas>
    </div>
  );
}
