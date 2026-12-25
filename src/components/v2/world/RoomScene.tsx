import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import Stage, { useDragged } from "./Stage";
import Maica3D from "./Maica3D";
import Burst from "./Burst";
import { PALETTES, type WorldPalette } from "./palette";
import { useWorldTheme } from "./useWorldTheme";
import { PROPS, Person } from "./props";
import type { StepKey } from "../../../lib/situations";
import { playSound } from "../../../lib/gameSound";
import { haptic } from "../../Confetti";

type V3 = [number, number, number];
import { FALLBACK, KITS, STATIONS, furnitureAt, type Kit } from "./roomKits";
export { FALLBACK, KITS, STATIONS, type Kit };


export type PinState = "done" | "next" | "todo";

interface Props {
  situationId: string;
  states: Record<StepKey, PinState>;
  selected: StepKey;
  onSelect: (k: StepKey) => void;
  /** Se dispara cuando se completa el último paso (para la explosión). */
  celebrate?: boolean;
  /** Cambia cuando se completó un paso nuevo: chispas y salto de Maica. */
  cheer?: number;
  height?: number;
  label: string;
}

/** Dibuja la chapa de un pin en un canvas (número, visto o signo de llamada). */
function usePinTexture(p: WorldPalette, state: PinState, index: number, boss: boolean) {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    if (g) {
      const fill = state === "done" ? p.mint : boss ? p.gold : state === "next" ? p.cobalt : p.ghost;
      g.beginPath();
      g.arc(64, 64, 54, 0, Math.PI * 2);
      g.fillStyle = fill;
      g.fill();
      g.lineWidth = 9;
      g.strokeStyle = "#ffffff";
      g.stroke();
      g.fillStyle = boss && state !== "done" ? "#1a1a2e" : "#ffffff";
      g.strokeStyle = g.fillStyle;
      if (state === "done") {
        g.lineWidth = 13;
        g.lineCap = "round";
        g.lineJoin = "round";
        g.beginPath();
        g.moveTo(40, 66);
        g.lineTo(57, 83);
        g.lineTo(89, 47);
        g.stroke();
      } else {
        g.font = "800 62px Unbounded, Figtree, system-ui, sans-serif";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(boss ? "!" : String(index + 1), 64, 68);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [p, state, index, boss]);
}

export function Pin({ p, k, index, state, selected, onSelect }: { p: WorldPalette; k: StepKey; index: number; state: PinState; selected: boolean; onSelect: (k: StepKey) => void }) {
  const ref = useRef<THREE.Sprite>(null);
  const dragged = useDragged();
  const tex = usePinTexture(p, state, index, k === "roleplay");
  const st = STATIONS[k];
  const press = useRef(0);
  useEffect(() => () => tex.dispose(), [tex]);

  useFrame((s, delta) => {
    const sp = ref.current;
    if (!sp) return;
    const t = s.clock.elapsedTime;
    press.current = Math.max(0, press.current - delta * 4);
    const pulse = state === "next" ? 1 + Math.sin(t * 4) * 0.07 : 1;
    const base = (selected ? 0.82 : 0.62) * pulse * (1 - press.current * 0.25);
    sp.scale.set(base, base, 1);
    sp.position.set(st.pin[0], st.pin[1] + Math.sin(t * 2 + index) * 0.06, st.pin[2]);
  });

  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (dragged.current) return;
    press.current = 1;
    onSelect(k);
  };

  return (
    <sprite
      ref={ref}
      position={st.pin}
      onClick={click}
      onPointerOver={() => (document.body.style.cursor = "pointer")}
      onPointerOut={() => (document.body.style.cursor = "")}
    >
      <spriteMaterial map={tex} depthTest={false} transparent />
    </sprite>
  );
}

/** Aro en el suelo bajo el puesto elegido. */
export function Ring({ p, at }: { p: WorldPalette; at: V3 }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((s) => {
    if (!ref.current) return;
    const k = 1 + Math.sin(s.clock.elapsedTime * 3) * 0.05;
    ref.current.scale.set(k, k, k);
  });
  return (
    <mesh ref={ref} position={at} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.72, 0.86, 40]} />
      <meshBasicMaterial color={p.gold} transparent opacity={0.9} />
    </mesh>
  );
}

/** Un puesto tocable: el mueble entero sirve de botón, no solo el pin. */
export function Station({ k, onSelect, children }: { k: StepKey; onSelect: (k: StepKey) => void; children: React.ReactNode }) {
  const dragged = useDragged();
  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        if (!dragged.current) onSelect(k);
      }}
      onPointerOver={() => (document.body.style.cursor = "pointer")}
      onPointerOut={() => (document.body.style.cursor = "")}
    >
      {children}
    </group>
  );
}

export function Shell({ p, accent }: { p: WorldPalette; accent: string }) {
  const tiles = useMemo(() => {
    const out: { x: number; z: number; alt: boolean }[] = [];
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) out.push({ x: -2.5 + i, z: -2.5 + j, alt: (i + j) % 2 === 1 });
    return out;
  }, []);
  return (
    <group>
      {/* Base de la maqueta */}
      <mesh position={[0, -0.25, 0]} receiveShadow>
        <boxGeometry args={[6.3, 0.5, 6.3]} />
        <meshLambertMaterial color={p.stone} flatShading />
      </mesh>
      {tiles.map((t) => (
        <mesh key={`${t.x}${t.z}`} position={[t.x, 0.005, t.z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[1, 1]} />
          <meshLambertMaterial color={t.alt ? p.floorAlt : p.floor} />
        </mesh>
      ))}
      {/* Alfombra con el color de la situación */}
      <mesh position={[0.2, 0.012, 0.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[2.6, 1.8]} />
        <meshLambertMaterial color={accent} transparent opacity={0.35} />
      </mesh>
      {/* Paredes: fondo y lateral */}
      <mesh position={[0, 1.1, -3.06]} receiveShadow>
        <boxGeometry args={[6.24, 2.2, 0.12]} />
        <meshLambertMaterial color={p.wall} />
      </mesh>
      <mesh position={[-3.06, 1.1, 0]} receiveShadow>
        <boxGeometry args={[0.12, 2.2, 6.24]} />
        <meshLambertMaterial color={p.wallSide} />
      </mesh>
      <mesh position={[0, 0.06, -2.99]}>
        <boxGeometry args={[6.1, 0.12, 0.03]} />
        <meshLambertMaterial color={accent} />
      </mesh>
      {/* Ventana */}
      <mesh position={[2.15, 1.35, -2.99]}>
        <boxGeometry args={[1.1, 0.85, 0.04]} />
        <meshLambertMaterial color={p.window} emissive={p.windowEmissive} emissiveIntensity={p.windowGlow} />
      </mesh>
      <mesh position={[2.15, 1.35, -2.96]}>
        <boxGeometry args={[0.05, 0.85, 0.02]} />
        <meshLambertMaterial color={p.paper} />
      </mesh>
      {/* Puerta de la llamada */}
      <mesh position={[-2.99, 0.9, 1.35]}>
        <boxGeometry args={[0.04, 1.8, 0.95]} />
        <meshLambertMaterial color={p.gold} emissive={p.gold} emissiveIntensity={0.12} />
      </mesh>
      <mesh position={[-2.96, 0.9, 1.68]}>
        <sphereGeometry args={[0.05, 8, 8]} />
        <meshLambertMaterial color={p.ink} />
      </mesh>
    </group>
  );
}

export default function RoomScene({ situationId, states, selected, onSelect, celebrate = false, cheer = 0, height = 360, label }: Props) {
  const theme = useWorldTheme();
  const p = PALETTES[theme];
  const kit = KITS[situationId] ?? FALLBACK;
  const accent = p[kit.accent];
  const [hop, setHop] = useState(0);
  const [burst, setBurst] = useState(celebrate);
  useEffect(() => {
    if (!cheer) return;
    const id = window.setTimeout(() => {
      setBurst(true);
      setHop((h) => h + 1);
      playSound("brick");
      haptic([18, 40, 18]);
    }, 450);
    return () => window.clearTimeout(id);
  }, [cheer]);
  const Quiz = PROPS[kit.quiz];
  const Dialogue = PROPS[kit.dialogue];
  const quizAt = furnitureAt(kit, "quiz");
  const talkAt = furnitureAt(kit, "dialogue");
  const order: StepKey[] = ["phrases", "dialogue", "quiz", "roleplay"];

  const select = (k: StepKey) => {
    playSound("tap");
    haptic(10);
    setHop((h) => h + 1);
    onSelect(k);
  };

  return (
    <Stage palette={p} fit={8.6} target={0.9} height={height} label={label} initialRotation={0}>
      <Shell p={p} accent={accent} />

      <Station k="phrases" onSelect={select}>
        <PROPS.Board p={p} position={STATIONS.phrases.at} accent={accent} />
      </Station>
      <Station k="quiz" onSelect={select}>
        <Quiz p={p} position={quizAt.at} rotationY={quizAt.r} accent={accent} />
        <Person p={p} position={[-2.45, 0, -1.7]} rotationY={Math.PI / 2} accent={p.cobaltDeep} />
      </Station>
      <Station k="dialogue" onSelect={select}>
        <Dialogue p={p} position={talkAt.at} rotationY={talkAt.r} accent={accent} />
        <Person p={p} position={[2.3, 0, 1.2]} rotationY={-Math.PI * 0.75} accent={p.rose} />
      </Station>
      <Station k="roleplay" onSelect={select}>
        <Person p={p} boss position={STATIONS.roleplay.at} rotationY={Math.PI / 2} accent={p.ink} />
      </Station>

      {kit.decor.map((d, i) => {
        const C = PROPS[d.k];
        return <C key={i} p={p} position={d.at} rotationY={d.r ?? 0} accent={accent} />;
      })}

      <Ring p={p} at={STATIONS[selected].ring} />
      {order.map((k, i) => (
        <Pin key={k} p={p} k={k} index={i} state={states[k]} selected={selected === k} onSelect={select} />
      ))}

      <Maica3D position={[0.4, 0, 2.2]} rotationY={-0.5} scale={1.2} hopSignal={hop} mood={celebrate ? "celebrating" : "happy"} />
      {burst && <Burst at={[0.4, 1.2, 2.2]} colors={[p.gold, p.mint, p.cobaltLight, p.rose]} onDone={() => setBurst(false)} />}
    </Stage>
  );
}
