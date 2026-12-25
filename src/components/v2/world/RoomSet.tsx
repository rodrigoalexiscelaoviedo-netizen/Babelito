import { useCallback, useEffect, useMemo } from "react";
import * as THREE from "three";
import type { StepKey } from "../../../lib/situations";
import Model, { type Part } from "./Model";
import Npc from "./Npc";
import { Station } from "./RoomScene";
import { LOOK_EXTRA } from "./npcLooks";
import { picture, put, type Ctx } from "./pieces";
import { drawBoard, drawFloor, drawView, type BoardSpec } from "./roomArt";
import { STATIONS } from "./roomKits";
import { ROOM_SPECS, type RoomSpec } from "./roomSpecs";
import type { WorldPalette } from "./palette";

const DESK = STATIONS.quiz;
const TABLE = STATIONS.dialogue;
/** La mesa queda de frente a ti, no de canto. */
const TABLE_R = Math.PI / 4;

function useCanvas(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    if (g) draw(g);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [w, h, draw]);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

function Panel({ spec, ctx, at, size, ry = 0 }: { spec: BoardSpec; ctx: Ctx; at: [number, number, number]; size: [number, number]; ry?: number }) {
  const tex = useCanvas(1024, 576, useCallback((g: CanvasRenderingContext2D) => drawBoard(g, spec, ctx), [spec, ctx]));
  return (
    <mesh position={at} rotation={[0, ry, 0]}>
      <planeGeometry args={size} />
      <meshBasicMaterial map={tex} />
    </mesh>
  );
}

/** Lo que comparten todas las salas: zócalos, puerta, marcos y, en primera persona, techo y cuadros. */
function shellParts(c: Ctx, s: RoomSpec): Part[] {
  return [
    { s: [6, 0.1, 0.03], at: [0, 0.05, -2.98], c: c.woodDark },
    { s: [0.03, 0.1, 6], at: [-2.98, 0.05, 0], c: c.woodDark },
    { s: [0.07, 1.9, 0.09], at: [-2.965, 0.95, 0.83], c: c.woodDark },
    { s: [0.07, 1.9, 0.09], at: [-2.965, 0.95, 1.87], c: c.woodDark },
    { s: [0.07, 0.09, 1.13], at: [-2.965, 1.9, 1.35], c: c.woodDark },
    { s: [0.02, 0.7, 0.2], at: [-2.965, 1.3, 1.12], c: c.p.window },
    { g: "soft", s: [0.03, 0.16, 0.24], at: [-2.985, 1.45, 2.12], c: c.p.cobalt },
    ...(s.side ? [{ g: "soft", s: [0.04, 0.9, 1.46], at: [-2.985, 1.62, -1.72], c: c.wood } as Part] : []),
    { g: "soft", s: [2.14, 1.26, 0.07], at: [-0.15, 1.45, -2.93], c: s.board.kind === "poster" || s.board.kind === "map" || s.board.kind === "plan" || s.board.kind === "notes" || s.board.kind === "eyes" ? c.wood : c.p.ink },
    ...(s.slats ? Array.from({ length: 26 }, (_, i): Part => ({ s: [0.05, 2.1, 0.025], at: [-1.4 + i * 0.1, 1.15, -2.98], c: c.wood })) : []),
    ...put(s.under ?? [], [-0.15, 0, -2.78]),
    // Marco de la ventana
    { s: [1.2, 0.06, 0.07], at: [2.15, 1.0, -2.95], c: c.white },
    { s: [1.2, 0.06, 0.05], at: [2.15, 1.83, -2.95], c: c.white },
    { s: [0.05, 0.86, 0.05], at: [1.58, 1.41, -2.95], c: c.white },
    { s: [0.05, 0.86, 0.05], at: [2.72, 1.41, -2.95], c: c.white },
  ];
}

function indoorParts(c: Ctx, s: RoomSpec): Part[] {
  const [wall, side] = s.walls;
  return [
    { s: [6.24, 0.5, 0.12], at: [0, 2.45, -3.06], c: wall },
    { s: [6.24, 2.7, 0.12], at: [0, 1.35, 3.05], c: wall },
    { s: [0.12, 0.5, 6.24], at: [-3.06, 2.45, 0], c: side },
    { s: [0.12, 2.7, 6.24], at: [3.05, 1.35, 0], c: side },
    { s: [6.1, 0.06, 0.03], at: [0, 2.2, -2.98], c: c.white },
    { s: [6.1, 0.06, 0.03], at: [0, 2.2, 2.975], c: c.white },
    { s: [0.03, 0.06, 6.1], at: [-2.98, 2.2, 0], c: c.white },
    { s: [0.03, 0.06, 6.1], at: [2.975, 2.2, 0], c: c.white },
    ...put(picture(c, ...s.art), [2.97, 1.5, 0.75], -Math.PI / 2),
    ...put(picture(c, s.art[1], s.art[0]), [1.85, 1.5, 2.97], Math.PI),
    ...(s.lamps
      ? [-0.27, 0.27].flatMap((d): Part[] => [
          { g: "cyl", s: [0.008, 0.008, 0.6], at: [TABLE.at[0] + d, 2.42, TABLE.at[2] - d], c: c.metal },
          { g: "cyl", s: [0.05, 0.17, 0.16], at: [TABLE.at[0] + d, 2.05, TABLE.at[2] - d], c: s.lamps! },
        ])
      : []),
  ];
}

/** El decorado de una situación, a partir de su ficha (roomSpecs.ts). */
export default function RoomSet({ id, p, tone, night, fp, exploring, pick }: { id: string; p: WorldPalette; tone: (hex: string) => string; night: boolean; fp: boolean; exploring: boolean; pick: (k: StepKey) => void }) {
  const ctx = useMemo<Ctx>(() => {
    const k = (day: string, dark = day) => tone(night ? dark : day);
    return { p, night, k, wood: k("#d8a878", "#a07a78"), woodDark: k("#a97648", "#6d5064"), metal: k("#4a5074", "#1b1f48"), steel: k("#c4cbe2", "#8f98c9"), white: p.paper, cream: k("#fbf3e2", "#ddd6ea") };
  }, [p, tone, night]);
  const s = useMemo(() => ROOM_SPECS[id](ctx), [id, ctx]);
  const shell = useMemo(() => shellParts(ctx, s), [ctx, s]);
  const indoor = useMemo(() => indoorParts(ctx, s), [ctx, s]);

  const floor = useCanvas(1024, 1024, useCallback((g: CanvasRenderingContext2D) => drawFloor(g, s.floor, ctx), [s, ctx]));
  const view = useCanvas(512, 384, useCallback((g: CanvasRenderingContext2D) => drawView(g, s.view, ctx), [s, ctx]));
  const clock = useCanvas(256, 256, useCallback((g: CanvasRenderingContext2D) => {
    const now = new Date();
    g.translate(128, 128);
    g.fillStyle = p.ink;
    g.beginPath();
    g.arc(0, 0, 126, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.arc(0, 0, 108, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#1a1a2e";
    g.lineCap = "round";
    const hand = (turn: number, from: number, to: number, w: number) => {
      const a = turn * Math.PI * 2 - Math.PI / 2;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(Math.cos(a) * from, Math.sin(a) * from);
      g.lineTo(Math.cos(a) * to, Math.sin(a) * to);
      g.stroke();
    };
    for (let i = 0; i < 12; i++) hand(i / 12, 86, 96, 8);
    hand(((now.getHours() % 12) + now.getMinutes() / 60) / 12, 0, 52, 14);
    hand(now.getMinutes() / 60, 0, 78, 9);
  }, [p.ink]));

  return (
    <group>
      {/* De noche la sala está encendida: luz cálida sobre la mesa y el mostrador */}
      {night && (
        <>
          <pointLight position={[1.0, 2.0, 0.3]} color="#ffd9a0" intensity={9} distance={6.5} decay={1.6} />
          <pointLight position={[-1.3, 2.0, -0.6]} color="#ffd9a0" intensity={9} distance={6.5} decay={1.6} />
        </>
      )}
      <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[6, 6]} />
        <meshLambertMaterial map={floor} />
      </mesh>
      {/* Pintura de las paredes */}
      <mesh position={[0, 1.1, -2.994]} receiveShadow>
        <planeGeometry args={[6, 2.2]} />
        <meshLambertMaterial color={s.walls[0]} />
      </mesh>
      <mesh position={[-2.994, 1.1, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[6, 2.2]} />
        <meshLambertMaterial color={s.walls[1]} />
      </mesh>
      <mesh position={[2.15, 1.42, -2.955]}>
        <planeGeometry args={[1.1, 0.8]} />
        <meshBasicMaterial map={view} />
      </mesh>
      <mesh position={[-2.97, 1.72, 0.25]} rotation={[0, Math.PI / 2, 0]}>
        <circleGeometry args={[0.24, 32]} />
        <meshBasicMaterial map={clock} transparent />
      </mesh>
      {s.side && <Panel spec={s.side} ctx={ctx} at={[-2.955, 1.62, -1.72]} size={[1.38, 0.8]} ry={Math.PI / 2} />}

      <Model parts={shell} cast={false} />
      <Station k="phrases" onSelect={pick}>
        <Panel spec={s.board} ctx={ctx} at={[-0.15, 1.45, -2.885]} size={[2.02, 1.14]} />
      </Station>
      <Station k="quiz" onSelect={pick}>
        <Model parts={s.desk} position={DESK.at} rotationY={DESK.r} />
      </Station>
      <Station k="dialogue" onSelect={pick}>
        <Model parts={s.talk} position={TABLE.at} rotationY={TABLE_R} />
      </Station>
      <Model parts={s.decor} />
      {s.guest && <Npc p={p} look={LOOK_EXTRA} seated={s.guest.seated} position={s.guest.at} faceTo={exploring ? [0.4, 1.3, 2.4] : s.guest.face} accent={p.gold} />}

      {fp && (
        <group>
          <Model parts={indoor} cast={false} />
          <mesh position={[0, 2.7, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[6.2, 6.2]} />
            <meshBasicMaterial color={ctx.k("#eceef8", "#30376f")} />
          </mesh>
          {[[-1.4, -1.2], [1.4, -1.6], [-1.4, 1.4]].map(([x, z]) => (
            <mesh key={`${x}${z}`} position={[x, 2.695, z]} rotation={[Math.PI / 2, 0, 0]}>
              <planeGeometry args={[1.1, 0.5]} />
              <meshBasicMaterial color={night ? "#ffe9b8" : "#fffdf4"} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}
