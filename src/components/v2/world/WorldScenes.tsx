import { useEffect, useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import Stage, { useDragged } from "./Stage";
import Maica3D from "./Maica3D";
import { PALETTES, type WorldPalette } from "./palette";
import { useWorldTheme } from "./useWorldTheme";
import { Bench, Machine, Plant, Shelf, Sofa, Table } from "./props";
import { playSound } from "../../../lib/gameSound";
import { haptic } from "../../Confetti";

type V3 = [number, number, number];

/** Isla redonda de base, la misma de la torre en más chico. */
function Island({ p, r = 3.4 }: { p: WorldPalette; r?: number }) {
  return (
    <group>
      <mesh position={[0, -0.4, 0]} receiveShadow>
        <cylinderGeometry args={[r, r - 0.4, 0.7, 8]} />
        <meshLambertMaterial color={p.stone} flatShading />
      </mesh>
      <mesh position={[0, -0.03, 0]} receiveShadow>
        <cylinderGeometry args={[r + 0.05, r + 0.05, 0.06, 8]} />
        <meshLambertMaterial color={p.grass} flatShading />
      </mesh>
    </group>
  );
}

/** Un dibujo simple en un canvas, para los carteles flotantes. */
function useGlyph(kind: string, bg: string) {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    if (g) {
      g.fillStyle = bg;
      g.beginPath();
      g.roundRect(8, 8, 112, 112, 30);
      g.fill();
      g.strokeStyle = g.fillStyle = "#ffffff";
      g.lineWidth = 10;
      g.lineCap = "round";
      if (kind === "builder") {
        [
          [26, 72, 36],
          [66, 72, 36],
          [46, 44, 36],
        ].forEach(([x, y, w]) => g.fillRect(x, y, w, 20));
      } else if (kind === "speed") {
        g.beginPath();
        g.arc(64, 68, 32, 0, Math.PI * 2);
        g.stroke();
        g.beginPath();
        g.moveTo(64, 68);
        g.lineTo(64, 48);
        g.moveTo(64, 68);
        g.lineTo(78, 76);
        g.moveTo(54, 26);
        g.lineTo(74, 26);
        g.stroke();
      } else if (kind === "pairs") {
        g.font = "800 70px system-ui, sans-serif";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText("♪", 50, 68);
        g.fillText("♪", 82, 60);
      } else {
        g.beginPath();
        g.arc(56, 56, 24, 0, Math.PI * 2);
        g.stroke();
        g.beginPath();
        g.moveTo(74, 74);
        g.lineTo(96, 96);
        g.stroke();
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [kind, bg]);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

export interface ArcadeGame {
  id: string;
  best: number;
}

function Cabinet({ p, id, at, color, index, onOpen }: { p: WorldPalette; id: string; at: V3; color: string; index: number; onOpen: (id: string) => void }) {
  const ref = useRef<THREE.Group>(null);
  const sign = useRef<THREE.Sprite>(null);
  const dragged = useDragged();
  const press = useRef(0);
  const hover = useRef(false);
  const tex = useGlyph(id, color);

  useFrame((s, delta) => {
    const t = s.clock.elapsedTime;
    press.current = Math.max(0, press.current - delta * 3.5);
    if (ref.current) {
      const k = press.current;
      const base = hover.current ? 1.05 : 1;
      ref.current.scale.set(base * (1 + k * 0.15), base * (1 - k * 0.2), base * (1 + k * 0.15));
    }
    if (sign.current) sign.current.position.y = 2.45 + Math.sin(t * 2 + index * 1.3) * 0.1;
  });

  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (dragged.current) return;
    press.current = 1;
    playSound("tap");
    haptic(12);
    window.setTimeout(() => onOpen(id), 220);
  };

  return (
    <group position={at}>
      <group
        ref={ref}
        rotation={[0, Math.PI / 4, 0]}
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
        <Machine p={p} accent={color} />
      </group>
      <sprite ref={sign} position={[0, 2.45, 0]} scale={[0.75, 0.75, 1]}>
        <spriteMaterial map={tex} depthTest={false} transparent />
      </sprite>
    </group>
  );
}

/** Jugar: una isla con cuatro máquinas de arcade, una por juego. */
export function ArcadeScene({ games, onOpen, height = 320, label }: { games: string[]; onOpen: (id: string) => void; height?: number; label: string }) {
  const theme = useWorldTheme();
  const p = PALETTES[theme];
  const colors = [p.cobalt, p.gold, p.cobaltLight, p.mint];
  const slots: V3[] = [
    [-1.9, 0, 1.9],
    [-0.65, 0, 0.65],
    [0.65, 0, -0.65],
    [1.9, 0, -1.9],
  ];
  return (
    <Stage palette={p} fit={6.6} target={0.8} height={height} label={label} rotatable={false}>
      <Island p={p} r={3.7} />
      {games.slice(0, 4).map((g, i) => (
        <Cabinet key={g} p={p} id={g} at={slots[i]} color={colors[i]} index={i} onOpen={onOpen} />
      ))}
      <Plant p={p} position={[-2.2, 0, -1.4]} />
      <Bench p={p} position={[1.4, 0, 1.8]} rotationY={-Math.PI / 4} accent={p.rose} />
      <Maica3D palette={p} position={[0.2, 0, 2.2]} rotationY={0.7} scale={1.05} mood="celebrating" />
    </Stage>
  );
}

/** Biblioteca: estanterías, una mesa de lectura y Maica leyendo. */
export function LibraryScene({ height = 260, label }: { height?: number; label: string }) {
  const theme = useWorldTheme();
  const p = PALETTES[theme];
  return (
    <Stage palette={p} fit={6.4} target={0.7} height={height} label={label}>
      <Island p={p} r={3.5} />
      <Shelf p={p} position={[-1.6, 0, -1.6]} rotationY={Math.PI / 4} accent={p.cobaltLight} />
      <Shelf p={p} position={[0.1, 0, -2.2]} rotationY={Math.PI / 4} accent={p.mint} />
      <Shelf p={p} position={[-2.2, 0, 0.1]} rotationY={Math.PI / 4} accent={p.rose} />
      <Table p={p} position={[0.9, 0, 0.6]} rotationY={Math.PI / 4} accent={p.gold} />
      <Plant p={p} position={[2.2, 0, -1.2]} />
      <Maica3D palette={p} position={[-0.4, 0, 1.4]} rotationY={0.6} scale={1.05} />
    </Stage>
  );
}

function Trophy({ p }: { p: WorldPalette }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((s) => {
    if (ref.current) ref.current.rotation.y = s.clock.elapsedTime * 0.8;
  });
  return (
    <group ref={ref} position={[0, 1.15, 0]}>
      <mesh castShadow>
        <cylinderGeometry args={[0.3, 0.12, 0.42, 8]} />
        <meshLambertMaterial color={p.gold} emissive={p.gold} emissiveIntensity={0.2} flatShading />
      </mesh>
      <mesh position={[0, -0.3, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.22, 0.16, 8]} />
        <meshLambertMaterial color={p.goldDeep} flatShading />
      </mesh>
    </group>
  );
}

/** Perfil: el rincón de Maica, con un trofeo que lleva tu nivel. */
export function MeScene({ level, height = 260, label, onMaicaTap }: { level: string; height?: number; label: string; onMaicaTap?: () => void }) {
  const theme = useWorldTheme();
  const p = PALETTES[theme];
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 192;
    c.height = 96;
    const g = c.getContext("2d");
    if (g) {
      g.fillStyle = p.gold;
      g.beginPath();
      g.roundRect(6, 6, 180, 84, 30);
      g.fill();
      g.fillStyle = "#1a1a2e";
      g.font = "800 56px Unbounded, Figtree, system-ui, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(level, 96, 52);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [level, p.gold]);
  useEffect(() => () => tex.dispose(), [tex]);

  return (
    <Stage palette={p} fit={6.2} target={0.8} height={height} label={label}>
      <Island p={p} r={3.2} />
      <Sofa p={p} position={[-0.9, 0, -1.3]} rotationY={Math.PI / 4} accent={p.cobalt} />
      <Plant p={p} position={[-2.1, 0, 0.3]} />
      <group position={[1.3, 0, -0.6]}>
        <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.7, 0.8, 0.7]} />
          <meshLambertMaterial color={p.paper} flatShading />
        </mesh>
        <Trophy p={p} />
        <sprite position={[0, 1.95, 0]} scale={[0.9, 0.45, 1]}>
          <spriteMaterial map={tex} depthTest={false} transparent />
        </sprite>
      </group>
      <Maica3D palette={p} position={[0, 0, 1.0]} rotationY={0.5} scale={1.35} onTap={onMaicaTap} />
    </Stage>
  );
}
