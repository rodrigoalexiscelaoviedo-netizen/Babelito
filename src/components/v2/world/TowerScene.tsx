import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import type { Level } from "../../../lib/types";
import { LEVELS } from "../../../lib/leveling";
import { localDateISO } from "../../../lib/dates";
import { playSound } from "../../../lib/gameSound";
import { haptic } from "../../Confetti";
import Stage, { useDragged } from "./Stage";
import Maica3D, { type Maica3DMood } from "./Maica3D";
import Burst from "./Burst";
import { PALETTES, type WorldPalette } from "./palette";
import { prefersReducedMotion, useWorldTheme } from "./useWorldTheme";

const FLOOR_H = 0.9;
const SIZES = [4.2, 3.7, 3.2, 2.7, 2.2];
const ROWS = 4;
const SEEN_KEY = "babelito:v2:landed";

const floorY = (i: number) => i * FLOOR_H;

export interface TowerBrick {
  key: string;
  done: boolean;
}

interface Props {
  level: Level;
  percent: number;
  bricks: TowerBrick[];
  mood?: Maica3DMood;
  height?: number | string;
  /** Altura del punto al que mira la cámara (más alto = la torre sube en pantalla). */
  target?: number;
  label: string;
  onBrickTap?: (index: number) => void;
  onMaicaTap?: () => void;
  onLand?: (index: number) => void;
}

function readSeen(): Set<string> {
  try {
    const raw = localStorage.getItem(SEEN_KEY) ?? "";
    const [date, ...keys] = raw.split("|");
    return date === localDateISO() ? new Set(keys) : new Set();
  } catch {
    return new Set();
  }
}
function writeSeen(seen: Set<string>) {
  try {
    localStorage.setItem(SEEN_KEY, [localDateISO(), ...seen].join("|"));
  } catch {
    /* sin almacenamiento */
  }
}

/** Sube los pisos uno a uno la primera vez que se abre en la sesión. */
function useRise(index: number) {
  const ref = useRef<THREE.Group>(null);
  const t = useRef(0);
  const animate = useMemo(() => {
    if (prefersReducedMotion()) return false;
    try {
      return sessionStorage.getItem("babelito:v2:risen") !== "1";
    } catch {
      return false;
    }
  }, []);
  useFrame((_, delta) => {
    if (!ref.current) return;
    if (!animate) {
      ref.current.scale.y = 1;
      return;
    }
    t.current += delta;
    const p = Math.min(1, Math.max(0, (t.current - index * 0.14) / 0.5));
    const c1 = 1.70158;
    const ease = p === 0 ? 0.001 : 1 + (c1 + 1) * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
    ref.current.scale.y = Math.max(0.001, ease);
  });
  useEffect(() => {
    if (!animate) return;
    const id = window.setTimeout(() => {
      try {
        sessionStorage.setItem("babelito:v2:risen", "1");
      } catch {
        /* nada */
      }
    }, 1500);
    return () => window.clearTimeout(id);
  }, [animate]);
  return ref;
}

function Windows({ s, y, p, count }: { s: number; y: number; p: WorldPalette; count: number }) {
  const mat = useMemo(
    () => new THREE.MeshLambertMaterial({ color: p.window, emissive: p.windowEmissive, emissiveIntensity: p.windowGlow }),
    [p.window, p.windowEmissive, p.windowGlow]
  );
  const items: { pos: [number, number, number]; rot: number }[] = [];
  const step = s / count;
  for (let k = 0; k < count; k++) {
    const u = -s / 2 + step * (k + 0.5);
    items.push({ pos: [u, y, s / 2 + 0.005], rot: 0 });
    items.push({ pos: [s / 2 + 0.005, y, -u], rot: Math.PI / 2 });
    items.push({ pos: [-u, y, -s / 2 - 0.005], rot: Math.PI });
    items.push({ pos: [-s / 2 - 0.005, y, u], rot: -Math.PI / 2 });
  }
  return (
    <>
      {items.map((w, i) => (
        <mesh key={i} position={w.pos} rotation={[0, w.rot, 0]} material={mat}>
          <boxGeometry args={[0.24, 0.42, 0.04]} />
        </mesh>
      ))}
    </>
  );
}

function BuiltFloor({ i, p }: { i: number; p: WorldPalette }) {
  const ref = useRise(i);
  const s = SIZES[i];
  return (
    <group position={[0, floorY(i), 0]}>
      <group ref={ref}>
        <mesh position={[0, FLOOR_H / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[s, FLOOR_H, s]} />
          <meshLambertMaterial color={p.cobalt} flatShading />
        </mesh>
        <mesh position={[0, FLOOR_H - 0.06, 0]} castShadow receiveShadow>
          <boxGeometry args={[s + 0.18, 0.12, s + 0.18]} />
          <meshLambertMaterial color={p.cobaltLight} flatShading />
        </mesh>
        <Windows s={s} y={FLOOR_H * 0.45} p={p} count={s > 3.5 ? 4 : 3} />
        {i === 0 && (
          <mesh position={[0.25, 0.33, s / 2 + 0.02]}>
            <boxGeometry args={[0.46, 0.66, 0.06]} />
            <meshLambertMaterial color={p.ink} />
          </mesh>
        )}
      </group>
    </group>
  );
}

/** El piso actual: un muro de ladrillos que crece con el porcentaje. */
function CurrentFloor({ i, p, percent }: { i: number; p: WorldPalette; percent: number }) {
  const ref = useRise(i);
  const s = SIZES[i];
  const inst = useRef<THREE.InstancedMesh>(null);
  const n = Math.max(4, Math.round(s / 0.46));
  const bl = s / n;
  const bh = FLOOR_H / ROWS;
  const total = ROWS * 4 * n;
  const count = Math.round((Math.max(0, Math.min(100, percent)) / 100) * total);

  useLayoutEffect(() => {
    const m = inst.current;
    if (!m) return;
    const dummy = new THREE.Object3D();
    const base = new THREE.Color(p.gold);
    const alt = new THREE.Color(p.goldDeep);
    let idx = 0;
    for (let r = 0; r < ROWS && idx < count; r++) {
      for (let side = 0; side < 4 && idx < count; side++) {
        for (let j = 0; j < n && idx < count; j++) {
          const off = r % 2 === 0 ? 0 : bl / 2;
          const u = -s / 2 + bl * (j + 0.5) + off - (j === n - 1 && off ? bl : 0);
          const y = bh * (r + 0.5);
          const e = s / 2 - 0.14;
          const pos: [number, number, number][] = [
            [u, y, e],
            [e, y, -u],
            [-u, y, -e],
            [-e, y, u],
          ];
          dummy.position.set(...pos[side]);
          dummy.rotation.set(0, side % 2 === 0 ? 0 : Math.PI / 2, 0);
          dummy.scale.set(0.94, 0.9, 1);
          dummy.updateMatrix();
          m.setMatrixAt(idx, dummy.matrix);
          m.setColorAt(idx, (r + j + side) % 3 === 0 ? alt : base);
          idx++;
        }
      }
    }
    m.count = idx;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [count, n, bl, bh, s, p.gold, p.goldDeep]);

  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(s, FLOOR_H, s)), [s]);
  const lineRef = useRef<THREE.LineSegments>(null);
  useLayoutEffect(() => {
    lineRef.current?.computeLineDistances();
  }, [edges]);

  return (
    <group position={[0, floorY(i), 0]}>
      <group ref={ref}>
        <mesh position={[0, 0.03, 0]} receiveShadow>
          <boxGeometry args={[s, 0.06, s]} />
          <meshLambertMaterial color={p.goldLight} />
        </mesh>
        <instancedMesh ref={inst} args={[undefined, undefined, total]} castShadow receiveShadow>
          <boxGeometry args={[bl, bh, 0.28]} />
          <meshLambertMaterial flatShading />
        </instancedMesh>
        <lineSegments ref={lineRef} geometry={edges} position={[0, FLOOR_H / 2, 0]}>
          <lineDashedMaterial color={p.goldDeep} dashSize={0.12} gapSize={0.1} transparent opacity={0.8} />
        </lineSegments>
      </group>
    </group>
  );
}

function GhostFloor({ i, p }: { i: number; p: WorldPalette }) {
  const s = SIZES[i];
  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(s, FLOOR_H, s)), [s]);
  const ref = useRef<THREE.LineSegments>(null);
  useLayoutEffect(() => {
    ref.current?.computeLineDistances();
  }, [edges]);
  return (
    <lineSegments ref={ref} geometry={edges} position={[0, floorY(i) + FLOOR_H / 2, 0]}>
      <lineDashedMaterial color={p.ghost} dashSize={0.14} gapSize={0.12} transparent opacity={0.5} />
    </lineSegments>
  );
}

function Flag({ y, p }: { y: number; p: WorldPalette }) {
  const flag = useRef<THREE.Mesh>(null);
  useFrame((st) => {
    if (flag.current) flag.current.rotation.y = Math.sin(st.clock.elapsedTime * 2.4) * 0.25;
  });
  return (
    <group position={[0, y, 0]}>
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 1, 6]} />
        <meshLambertMaterial color={p.ink} />
      </mesh>
      <mesh ref={flag} position={[0.02, 0.86, 0]}>
        <boxGeometry args={[0.02, 0.24, 0.42]} />
        <meshLambertMaterial color={p.gold} />
      </mesh>
    </group>
  );
}

function Tree({ pos, s = 1, p }: { pos: [number, number, number]; s?: number; p: WorldPalette }) {
  return (
    <group position={pos} scale={s}>
      <mesh position={[0, 0.18, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.08, 0.36, 6]} />
        <meshLambertMaterial color="#a46b12" flatShading />
      </mesh>
      <mesh position={[0, 0.55, 0]} castShadow>
        <icosahedronGeometry args={[0.32, 0]} />
        <meshLambertMaterial color={p.grass} flatShading />
      </mesh>
      <mesh position={[0.1, 0.8, 0.05]} castShadow>
        <icosahedronGeometry args={[0.2, 0]} />
        <meshLambertMaterial color={p.grass} flatShading />
      </mesh>
    </group>
  );
}

function Cloud({ pos, speed, p }: { pos: [number, number, number]; speed: number; p: WorldPalette }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((st) => {
    if (ref.current) ref.current.position.x = pos[0] + Math.sin(st.clock.elapsedTime * speed) * 0.6;
  });
  const color = p.paper;
  return (
    <group ref={ref} position={pos}>
      {[[0, 0, 0, 0.38], [0.4, -0.05, 0.1, 0.28], [-0.38, -0.08, 0, 0.26]].map(([x, y, z, r], k) => (
        <mesh key={k} position={[x, y, z]}>
          <icosahedronGeometry args={[r, 0]} />
          <meshLambertMaterial color={color} flatShading transparent opacity={0.9} />
        </mesh>
      ))}
    </group>
  );
}

type BrickPhase = "float" | "landing" | "landed";

function TodayBrick({
  index,
  done,
  seen,
  from,
  to,
  p,
  onTap,
  onLanded,
}: {
  index: number;
  done: boolean;
  seen: boolean;
  from: THREE.Vector3;
  to: THREE.Vector3;
  p: WorldPalette;
  onTap?: () => void;
  onLanded: () => void;
}) {
  const ref = useRef<THREE.Group>(null);
  const dragged = useDragged();
  const [phase, setPhase] = useState<BrickPhase>(done && seen ? "landed" : "float");
  const prog = useRef(0);
  const press = useRef(0);
  const hover = useRef(false);
  const [burst, setBurst] = useState(false);

  useEffect(() => {
    if (!done || phase !== "float") return;
    const id = window.setTimeout(() => setPhase("landing"), 700 + index * 450);
    return () => window.clearTimeout(id);
  }, [done, phase, index]);

  useFrame((st, delta) => {
    const g = ref.current;
    if (!g) return;
    const t = st.clock.elapsedTime;
    if (phase === "float") {
      g.position.set(from.x, from.y + Math.sin(t * 2 + index) * 0.09, from.z);
      g.rotation.y = Math.sin(t * 0.8 + index) * 0.4;
      const target = hover.current ? 1.15 : 1;
      press.current = Math.max(0, press.current - delta * 4);
      const sq = 1 - press.current * 0.35;
      g.scale.set(target * (1 + press.current * 0.2), target * sq, target * (1 + press.current * 0.2));
    } else if (phase === "landing") {
      prog.current = Math.min(1, prog.current + delta / 0.75);
      const k = prog.current;
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      g.position.lerpVectors(from, to, e);
      g.position.y += Math.sin(k * Math.PI) * 1.1;
      g.rotation.y = (1 - e) * Math.PI * 2;
      if (k >= 1) {
        setPhase("landed");
        setBurst(true);
        playSound("brick");
        haptic([18, 40, 18]);
        onLanded();
      }
    } else {
      g.position.copy(to);
      g.rotation.y = 0;
      const s = g.scale.y < 1 ? Math.min(1, g.scale.y + delta * 3) : 1;
      g.scale.set(1 + (1 - s) * 0.4, s, 1 + (1 - s) * 0.4);
    }
  });

  useEffect(() => {
    if (phase === "landed" && ref.current && burst) ref.current.scale.set(1.3, 0.6, 1.3);
  }, [phase, burst]);

  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (dragged.current || done) return;
    press.current = 1;
    playSound("tap");
    haptic(10);
    window.setTimeout(() => onTap?.(), 160);
  };

  const color = done ? p.mint : p.gold;
  return (
    <>
      <group
        ref={ref}
        position={phase === "landed" ? to : from}
        onClick={click}
        onPointerOver={() => {
          hover.current = !done;
          if (!done) document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          hover.current = false;
          document.body.style.cursor = "";
        }}
      >
        <mesh castShadow>
          <boxGeometry args={[0.72, 0.36, 0.36]} />
          <meshLambertMaterial color={color} flatShading emissive={done ? "#000" : p.gold} emissiveIntensity={done ? 0 : 0.18} />
        </mesh>
        <mesh position={[-0.13, 0.182, 0.07]}>
          <boxGeometry args={[0.28, 0.01, 0.07]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.55} />
        </mesh>
      </group>
      {burst && <Burst at={[to.x, to.y + 0.2, to.z]} colors={[p.gold, p.mint, p.cobaltLight, p.rose]} onDone={() => setBurst(false)} />}
    </>
  );
}

/**
 * La torre en 3D: una isla con un piso por nivel. Los superados son macizos,
 * el actual es un muro de ladrillos que crece con lo que falta para subir, y
 * los siguientes son solo el contorno. Los tres ladrillos del día flotan al
 * lado; cuando haces uno, vuela y encaja en tu piso.
 */
export default function TowerScene({ level, percent, bricks, mood = "happy", height = 380, target = 2.1, label, onBrickTap, onMaicaTap, onLand }: Props) {
  const theme = useWorldTheme();
  const p = PALETTES[theme];
  const current = Math.max(0, LEVELS.indexOf(level));
  const [seen] = useState(readSeen);
  const [hop, setHop] = useState(0);

  const s = SIZES[current];
  const top = floorY(current);
  const rowsBuilt = Math.ceil(((Math.max(0, Math.min(100, percent)) / 100) * ROWS) || 0);
  const landY = top + Math.min(FLOOR_H, rowsBuilt * (FLOOR_H / ROWS)) + 0.15;
  const floatY = top + FLOOR_H + 0.55;
  const R = s / 2 + 1.45;

  const slots = useMemo(
    () =>
      [-78, -45, -12].map((deg, j) => ({
        from: new THREE.Vector3(Math.cos((deg * Math.PI) / 180) * R, floatY + j * 0.12, Math.sin((deg * Math.PI) / 180) * R),
        to: new THREE.Vector3(-s / 2 + (s / 4) * (j + 1), landY, s / 2 - 0.14),
      })),
    [R, floatY, s, landY]
  );

  const topY = floorY(LEVELS.length);

  return (
    <Stage palette={p} fit={10.2} target={target} height={height} label={label} initialRotation={0}>
      {/* La isla */}
      <mesh position={[0, -0.12, 0]} receiveShadow>
        <boxGeometry args={[6.3, 0.24, 6.3]} />
        <meshLambertMaterial color={p.grass} flatShading />
      </mesh>
      <mesh position={[0, -0.7, 0]}>
        <boxGeometry args={[6.1, 0.92, 6.1]} />
        <meshLambertMaterial color={p.stone} flatShading />
      </mesh>
      {[0.6, 1.25, 1.9, 2.55].map((z, k) => (
        <mesh key={k} position={[0.25 + (k % 2) * 0.12, 0.01, 2.1 + k * 0.25]} receiveShadow>
          <boxGeometry args={[0.36, 0.04, 0.2]} />
          <meshLambertMaterial color={p.paper} />
        </mesh>
      ))}

      {LEVELS.map((lv, i) =>
        i < current ? <BuiltFloor key={lv} i={i} p={p} /> : i === current ? <CurrentFloor key={lv} i={i} p={p} percent={percent} /> : <GhostFloor key={lv} i={i} p={p} />
      )}
      <Flag y={topY} p={p} />

      <Tree pos={[2.5, 0, -1.6]} p={p} />
      <Tree pos={[-2.5, 0, -2.4]} s={0.8} p={p} />
      <Tree pos={[2.55, 0, 2.5]} s={0.7} p={p} />
      <Tree pos={[-2.55, 0, 0.6]} s={0.6} p={p} />
      {theme === "day" && (
        <>
          <Cloud pos={[-2.6, 5.4, -2.6]} speed={0.25} p={p} />
          <Cloud pos={[2.8, 4.6, -3]} speed={0.18} p={p} />
        </>
      )}

      <Maica3D palette={p} mood={mood} position={[-1.1, 0, 2.45]} rotationY={Math.PI / 5} scale={1.45} hopSignal={hop} onTap={onMaicaTap} />

      {bricks.slice(0, 3).map((b, j) => (
        <TodayBrick
          key={b.key}
          index={j}
          done={b.done}
          seen={seen.has(b.key)}
          from={slots[j].from}
          to={slots[j].to}
          p={p}
          onTap={() => onBrickTap?.(j)}
          onLanded={() => {
            seen.add(b.key);
            writeSeen(seen);
            setHop((h) => h + 1);
            onLand?.(j);
          }}
        />
      ))}
    </Stage>
  );
}
