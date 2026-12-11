import { useEffect, useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import Stage, { useDragged } from "./Stage";
import Maica3D from "./Maica3D";
import { PALETTES, type WorldPalette } from "./palette";
import { useWorldTheme } from "./useWorldTheme";
import { playSound } from "../../../lib/gameSound";
import { haptic } from "../../Confetti";

export interface PathRoom {
  id: string;
  level: string;
  /** Pasos hechos, de 0 a 4. */
  steps: number;
  recommended: boolean;
}

interface Props {
  floors: readonly string[];
  myFloor: string;
  /** Piso que se está mirando. */
  floor: string;
  rooms: PathRoom[];
  selected: string | null;
  onSelect: (id: string) => void;
  height?: number;
  label: string;
}

const COLS = 4;
const STEP = 1.32;
const W = COLS * STEP + 0.5;
const D = 2 * STEP + 0.5;


function textTexture(text: string, bg: string, fg: string) {
  const c = document.createElement("canvas");
  c.width = 192;
  c.height = 96;
  const g = c.getContext("2d");
  if (g) {
    g.fillStyle = bg;
    g.beginPath();
    g.roundRect(6, 6, 180, 84, 30);
    g.fill();
    g.fillStyle = fg;
    g.font = "800 54px Unbounded, Figtree, system-ui, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, 96, 52);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function FloorTag({ text, at, bg, fg }: { text: string; at: [number, number, number]; bg: string; fg: string }) {
  const tex = useMemo(() => textTexture(text, bg, fg), [text, bg, fg]);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <sprite position={at} scale={[0.9, 0.45, 1]}>
      <spriteMaterial map={tex} depthTest={false} transparent />
    </sprite>
  );
}

/** Marca sobre la sala recomendada: una flecha que rebota. */
function Marker({ p, at }: { p: WorldPalette; at: [number, number, number] }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((s) => {
    if (!ref.current) return;
    const t = s.clock.elapsedTime;
    ref.current.position.y = at[1] + Math.abs(Math.sin(t * 3)) * 0.22;
    ref.current.rotation.y = t * 1.5;
  });
  return (
    <group ref={ref} position={at}>
      <mesh rotation={[Math.PI, 0, 0]} castShadow>
        <coneGeometry args={[0.26, 0.46, 4]} />
        <meshLambertMaterial color={p.rose} emissive={p.rose} emissiveIntensity={0.35} flatShading />
      </mesh>
    </group>
  );
}

/** Una sala en miniatura: suelo, dos paredes con el color de su estado y sus estrellas. */
function MiniRoom({ p, room, at, selected, onSelect }: { p: WorldPalette; room: PathRoom; at: [number, number, number]; selected: boolean; onSelect: (id: string) => void }) {
  const ref = useRef<THREE.Group>(null);
  const dragged = useDragged();
  const hover = useRef(false);
  const press = useRef(0);
  const stars = room.steps >= 4 ? 3 : room.steps >= 3 ? 2 : room.steps >= 1 ? 1 : 0;
  const wall = room.steps >= 4 ? p.mint : room.steps > 0 ? p.cobaltLight : room.recommended ? p.gold : p.wall;
  const side = room.steps >= 4 ? p.mint : room.steps > 0 ? p.cobalt : room.recommended ? p.goldDeep : p.wallSide;

  useFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    press.current = Math.max(0, press.current - delta * 4);
    const target = 1.25 * (selected ? 1.12 : hover.current ? 1.06 : 1) * (1 - press.current * 0.15);
    const s = g.scale.x + (target - g.scale.x) * Math.min(1, delta * 12);
    g.scale.set(s, s, s);
  });

  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (dragged.current) return;
    press.current = 1;
    playSound("tap");
    haptic(10);
    onSelect(room.id);
  };

  return (
    <group
      ref={ref}
      position={at}
      onClick={click}
      onPointerOver={() => {
        hover.current = true;
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        hover.current = false;
        document.body.style.cursor = "";
      }}
    >
      <mesh position={[0, 0.03, 0]} receiveShadow castShadow>
        <boxGeometry args={[0.92, 0.06, 0.92]} />
        <meshLambertMaterial color={selected ? p.goldLight : p.floorAlt} />
      </mesh>
      <mesh position={[0, 0.32, -0.43]} castShadow receiveShadow>
        <boxGeometry args={[0.92, 0.56, 0.06]} />
        <meshLambertMaterial color={wall} flatShading />
      </mesh>
      <mesh position={[-0.43, 0.32, 0.03]} castShadow receiveShadow>
        <boxGeometry args={[0.06, 0.56, 0.86]} />
        <meshLambertMaterial color={side} flatShading />
      </mesh>
      {/* Un mueble cualquiera para que se lea como sala */}
      <mesh position={[0.12, 0.2, -0.1]} castShadow>
        <boxGeometry args={[0.36, 0.28, 0.26]} />
        <meshLambertMaterial color={room.steps >= 4 ? p.paper : p.rose} flatShading />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[-0.22 + i * 0.22, 0.66, -0.43]}>
          <octahedronGeometry args={[0.075, 0]} />
          <meshLambertMaterial color={i < stars ? p.gold : p.ghost} emissive={i < stars ? p.gold : "#000"} emissiveIntensity={i < stars ? 0.35 : 0} flatShading />
        </mesh>
      ))}
    </group>
  );
}

/**
 * El camino: tu torre vista piso a piso. Debajo, los pisos ya construidos como
 * bloque macizo; encima, el contorno de lo que falta. En el piso que miras,
 * sus salas en miniatura: el color dice cómo vas (sin empezar, a medias,
 * hecha), las estrellas brillan arriba y la flecha marca por dónde seguir.
 */
export default function PathScene({ floors, myFloor, floor, rooms, selected, onSelect, height = 400, label }: Props) {
  const theme = useWorldTheme();
  const p = PALETTES[theme];
  const mine = floors.indexOf(myFloor);
  const fi = Math.max(0, floors.indexOf(floor));
  const below = fi * 0.45;
  const above = floors.length - 1 - fi;
  const built = fi < mine;
  const current = fi === mine;

  const layout = useMemo(
    () =>
      rooms
        .filter((r) => r.level === floor)
        .map((r, i) => ({
          room: r,
          at: [-W / 2 + 0.25 + STEP / 2 + (i % COLS) * STEP, below + 0.12, -D / 2 + 0.25 + STEP / 2 + Math.floor(i / COLS) * STEP] as [number, number, number],
        })),
    [rooms, floor, below]
  );
  const rec = layout.find((x) => x.room.recommended);
  const slab = built ? p.cobalt : current ? p.gold : p.paper;

  return (
    <Stage palette={p} fit={8.2} target={below - 0.05} height={height} label={label} initialRotation={0}>
      {/* Isla */}
      <mesh position={[0, -0.45, 0]} receiveShadow>
        <cylinderGeometry args={[4.4, 3.9, 0.7, 8]} />
        <meshLambertMaterial color={p.stone} flatShading />
      </mesh>
      <mesh position={[0, -0.08, 0]} receiveShadow>
        <cylinderGeometry args={[4.45, 4.45, 0.06, 8]} />
        <meshLambertMaterial color={p.grass} flatShading />
      </mesh>

      {/* Pisos de abajo: macizos, uno por nivel */}
      {floors.slice(0, fi).map((f, i) => (
        <group key={f}>
          <mesh position={[0, i * 0.45 + 0.2, 0]} castShadow receiveShadow>
            <boxGeometry args={[W - 0.1, 0.4, D - 0.1]} />
            <meshLambertMaterial color={i < mine ? p.cobalt : p.stone} flatShading />
          </mesh>
          <mesh position={[0, i * 0.45 + 0.42, 0]}>
            <boxGeometry args={[W, 0.05, D]} />
            <meshLambertMaterial color={i < mine ? p.cobaltDeep : p.ghost} />
          </mesh>
          <FloorTag text={f} at={[W / 2 + 0.35, i * 0.45 + 0.22, D / 2]} bg={i < mine ? p.cobalt : p.paper} fg={i < mine ? "#ffffff" : p.ink} />
        </group>
      ))}

      {/* El piso que miras */}
      <mesh position={[0, below + 0.05, 0]} receiveShadow castShadow>
        <boxGeometry args={[W, 0.14, D]} />
        <meshLambertMaterial color={slab} flatShading />
      </mesh>
      <FloorTag text={floor} at={[W / 2 + 0.35, below + 0.3, D / 2]} bg={current ? p.gold : built ? p.cobalt : p.paper} fg={current || !built ? "#1a1a2e" : "#ffffff"} />
      {[
        [-W / 2 + 0.08, -D / 2 + 0.08],
        [W / 2 - 0.08, -D / 2 + 0.08],
        [-W / 2 + 0.08, D / 2 - 0.08],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, below + 0.7, z]} castShadow>
          <boxGeometry args={[0.14, 1.2, 0.14]} />
          <meshLambertMaterial color={built ? p.cobaltDeep : p.stone} flatShading />
        </mesh>
      ))}

      {/* Lo que falta por encima: solo contornos */}
      {Array.from({ length: above }, (_, i) => (
        <lineSegments key={i} position={[0, below + 1.35 + i * 0.5, 0]}>
          <edgesGeometry args={[new THREE.BoxGeometry(W, 0.3, D)]} />
          <lineBasicMaterial color={p.ghost} transparent opacity={0.45 - i * 0.12} />
        </lineSegments>
      ))}

      {layout.map(({ room, at }) => (
        <MiniRoom key={room.id} p={p} room={room} at={at} selected={selected === room.id} onSelect={onSelect} />
      ))}
      {rec && <Marker p={p} at={[rec.at[0], rec.at[1] + 1.3, rec.at[2]]} />}

      {/* Maica espera en el hueco libre del piso (ningún piso tiene ocho salas) */}
      {current && <Maica3D palette={p} position={[-W / 2 + 0.25 + STEP / 2 + 3 * STEP, below + 0.12, -D / 2 + 0.25 + STEP / 2 + STEP]} rotationY={0.4} scale={0.85} />}
    </Stage>
  );
}
