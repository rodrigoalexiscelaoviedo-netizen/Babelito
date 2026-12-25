import { useCallback, useEffect, useMemo } from "react";
import * as THREE from "three";
import Model, { type Part } from "./Model";
import Npc from "./Npc";
import { Station } from "./RoomScene";
import { furnitureAt, KITS } from "./roomKits";
import { LOOK_EXTRA } from "./npcLooks";
import type { RoomSetProps } from "./roomSets";

/**
 * Sala modelo: reunión de trabajo. Mantiene los cuatro puestos de siempre
 * (pantalla, escritorio, mesa y puerta); cambia todo lo que los rodea.
 */

const KIT = KITS["work-meetings"];
const DESK = furnitureAt(KIT, "quiz");
const TABLE = furnitureAt(KIT, "dialogue");
/** Compañera sentada en la punta de la mesa: en una reunión no estás a solas. */
const GUEST: [number, number, number] = [2.12, 0, -0.47];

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

/** Silla de oficina mirando a +z. */
function chair(x: number, z: number, ry: number, seat: string, metal: string): Part[] {
  const at = (dx: number, y: number, dz: number): [number, number, number] => [x + dx * Math.cos(ry) + dz * Math.sin(ry), y, z - dx * Math.sin(ry) + dz * Math.cos(ry)];
  return [
    { g: "soft", s: [0.46, 0.09, 0.44], at: at(0, 0.32, 0), r: [0, ry, 0], c: seat },
    { g: "soft", s: [0.42, 0.5, 0.07], at: at(0, 0.66, -0.23), r: [0, ry, 0], c: seat },
    { g: "cyl", s: [0.03, 0.03, 0.26], at: at(0, 0.16, 0), c: metal },
    { g: "cyl", s: [0.05, 0.21, 0.05], at: at(0, 0.035, 0), c: metal },
  ];
}

function laptop(x: number, y: number, z: number, ry: number, body: string, screen: string): Part[] {
  const s = Math.sin(ry);
  const c = Math.cos(ry);
  return [
    { g: "soft", s: [0.32, 0.018, 0.22], at: [x, y, z], r: [0, ry, 0], c: body },
    { s: [0.32, 0.21, 0.012], at: [x - s * 0.13, y + 0.1, z - c * 0.13], r: [0, ry, 0], c: body },
    { s: [0.29, 0.18, 0.004], at: [x - s * 0.122, y + 0.1, z - c * 0.122], r: [0, ry, 0], c: screen },
  ];
}

export default function MeetingRoom({ p, tone, night, fp, exploring, pick }: RoomSetProps) {
  const wood = tone(night ? "#a07a78" : "#d8a878");
  const woodDark = tone(night ? "#6d5064" : "#a97648");
  const seat = p.cobaltDeep;
  const metal = tone(night ? "#1b1f48" : "#4a5074");
  const steel = tone(night ? "#8f98c9" : "#c4cbe2");

  // ── Texturas ────────────────────────────────────────────────────────────────
  const floor = useCanvas(1024, 1024, useCallback((g: CanvasRenderingContext2D) => {
    const tones = night ? ["#8a6d78", "#806470", "#937581", "#866974"] : ["#e2ba8c", "#dcb182", "#e7c196", "#d7ab7b"];
    g.fillStyle = tone(night ? "#5f4a5c" : "#c99c6d");
    g.fillRect(0, 0, 1024, 1024);
    for (let r = 0; r < 20; r++) {
      const off = (r * 173) % 340;
      for (let i = -1; i < 4; i++) {
        g.fillStyle = tone(tones[(r * 5 + i * 3 + 7) % tones.length]);
        g.fillRect(i * 340 + off - 170, r * 51.2, 338, 49.5);
      }
    }
  }, [tone, night]));

  const slide = useCanvas(1024, 576, useCallback((g: CanvasRenderingContext2D) => {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, 1024, 576);
    g.fillStyle = p.cobalt;
    g.fillRect(0, 0, 26, 576);
    g.fillStyle = "#1a1a2e";
    g.font = "800 76px Unbounded, Figtree, system-ui, sans-serif";
    g.fillText("Launch plan", 84, 128);
    g.font = "600 42px Figtree, system-ui, sans-serif";
    ["Agenda", "Deadline", "Budget"].forEach((w, i) => {
      g.fillStyle = [p.cobalt, p.rose, p.mint][i];
      g.beginPath();
      g.arc(104, 226 + i * 92, 16, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#3b3f63";
      g.fillText(w, 146, 240 + i * 92);
    });
    [130, 190, 250, 330].forEach((h, i) => {
      g.fillStyle = i === 3 ? p.gold : p.cobaltLight;
      g.beginPath();
      g.roundRect(520 + i * 112, 496 - h, 78, h, 12);
      g.fill();
    });
  }, [p]));

  const view = useCanvas(512, 384, useCallback((g: CanvasRenderingContext2D) => {
    const sky = g.createLinearGradient(0, 0, 0, 384);
    sky.addColorStop(0, tone(night ? "#11153d" : "#8fc4ff"));
    sky.addColorStop(1, tone(night ? "#3a3f86" : "#e8f4ff"));
    g.fillStyle = sky;
    g.fillRect(0, 0, 512, 384);
    const blocks = [[0, 150, 80], [70, 210, 70], [135, 120, 90], [215, 250, 64], [272, 170, 84], [350, 225, 72], [415, 140, 97]];
    blocks.forEach(([x, h, w], i) => {
      g.fillStyle = tone(night ? ["#232862", "#1c2154"][i % 2] : ["#7f93d6", "#a3b3e8"][i % 2]);
      g.fillRect(x, 384 - h, w, h);
      for (let yy = 384 - h + 14; yy < 370; yy += 26)
        for (let xx = x + 11; xx < x + w - 12; xx += 20) {
          const lit = (xx * 7 + yy * 3) % 5 < 2;
          g.fillStyle = tone(night ? (lit ? "#ffd77a" : "#2c3272") : lit ? "#ffffff" : "#c6d2f7");
          g.fillRect(xx, yy, 9, 13);
        }
    });
  }, [tone, night]));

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

  /** Tablero de tareas detrás del escritorio. */
  const notes = useCanvas(768, 512, useCallback((g: CanvasRenderingContext2D) => {
    g.fillStyle = tone(night ? "#e9ebff" : "#ffffff");
    g.fillRect(0, 0, 768, 512);
    g.textAlign = "center";
    ["To do", "Doing", "Done"].forEach((w, i) => {
      const x = 128 + i * 256;
      g.fillStyle = "#3b3f63";
      g.font = "800 40px Figtree, system-ui, sans-serif";
      g.fillText(w, x, 64);
      if (i) {
        g.fillStyle = "#d5daf2";
        g.fillRect(i * 256 - 2, 24, 4, 464);
      }
      for (let k = 0; k < 3 - i; k++) {
        g.save();
        g.translate(x, 160 + k * 128);
        g.rotate(((k + i) % 2 ? 1 : -1) * 0.04);
        g.fillStyle = [p.gold, p.cobaltLight, p.grass, p.rose][(i * 2 + k) % 4];
        g.fillRect(-84, -48, 168, 96);
        g.fillStyle = "rgba(26,26,46,.35)";
        g.fillRect(-62, -22, 124, 9);
        g.fillRect(-62, 4, 84, 9);
        g.restore();
      }
    });
  }, [p, tone, night]));

  // ── Muebles ─────────────────────────────────────────────────────────────────
  const screenParts = useMemo<Part[]>(() => [
    { g: "soft", s: [2.14, 1.26, 0.07], at: [0, 0, 0], c: p.ink },
    { g: "soft", s: [2.1, 0.42, 0.34], at: [0, -1.24, 0.16], c: wood },
    { s: [2.0, 0.02, 0.02], at: [0, -1.24, 0.335], c: woodDark },
    { g: "soft", s: [0.7, 0.07, 0.1], at: [0, -0.99, 0.14], c: metal },
  ], [p, wood, woodDark, metal]);

  const tableParts = useMemo<Part[]>(() => [
    { g: "soft", s: [1.45, 0.07, 0.86], at: [0, 0.7, 0], c: wood },
    { g: "soft", s: [0.16, 0.66, 0.5], at: [-0.42, 0.34, 0], c: metal },
    { g: "soft", s: [0.16, 0.66, 0.5], at: [0.42, 0.34, 0], c: metal },
    // Portátil a un lado, para no tapar la cara de quien te habla
    ...laptop(0.38, 0.745, 0.12, Math.PI + 0.35, steel, p.cobaltLight),
    { g: "cyl", s: [0.045, 0.04, 0.09], at: [-0.36, 0.78, 0.18], c: p.rose },
    { g: "cyl", s: [0.045, 0.04, 0.09], at: [0.6, 0.78, -0.24], c: p.gold },
    { s: [0.2, 0.008, 0.27], at: [-0.12, 0.738, -0.2], r: [0, 0.2, 0], c: p.paper },
    { s: [0.2, 0.008, 0.27], at: [-0.09, 0.745, -0.18], r: [0, -0.1, 0], c: steel },
    { g: "cyl", s: [0.008, 0.008, 0.16], at: [0.06, 0.752, -0.2], r: [Math.PI / 2, 0, 0.5], c: p.cobalt },
  ], [p, wood, metal, steel]);

  const deskParts = useMemo<Part[]>(() => [
    { g: "soft", s: [1.5, 0.07, 0.75], at: [0, 0.7, 0], c: wood },
    { g: "soft", s: [0.4, 0.6, 0.6], at: [0.5, 0.35, 0], c: p.paper },
    { s: [0.14, 0.02, 0.02], at: [0.5, 0.5, 0.31], c: metal },
    { s: [0.14, 0.02, 0.02], at: [0.5, 0.28, 0.31], c: metal },
    { g: "soft", s: [0.06, 0.66, 0.6], at: [-0.68, 0.34, 0], c: metal },
    { g: "soft", s: [0.44, 0.29, 0.03], at: [-0.47, 0.98, -0.08], r: [0, 0.45, 0], c: p.ink },
    { s: [0.4, 0.25, 0.01], at: [-0.462, 0.98, -0.064], r: [0, 0.45, 0], c: p.cobaltLight },
    { g: "cyl", s: [0.02, 0.09, 0.12], at: [-0.47, 0.79, -0.09], c: p.ink },
    { g: "cyl", s: [0.045, 0.04, 0.09], at: [0.3, 0.78, 0.2], c: p.mint },
    { s: [0.21, 0.02, 0.28], at: [0.02, 0.745, 0.14], r: [0, 0.15, 0], c: p.rose },
    { s: [0.19, 0.022, 0.26], at: [0.025, 0.748, 0.14], r: [0, 0.15, 0], c: p.paper },
    // Lámpara de escritorio
    { g: "cyl", s: [0.08, 0.09, 0.02], at: [0.6, 0.745, -0.2], c: p.gold },
    { g: "cyl", s: [0.012, 0.012, 0.36], at: [0.6, 0.92, -0.2], c: p.gold },
    { g: "cyl", s: [0.05, 0.1, 0.12], at: [0.55, 1.12, -0.16], r: [0.3, 0, 0.35], c: p.gold },
  ], [p, wood, metal]);

  const decorParts = useMemo<Part[]>(() => {
    const leaf = p.grass;
    const leafDark = p.grassDeep;
    const leaves: Part[] = Array.from({ length: 9 }, (_, i) => {
      const a = (i / 9) * Math.PI * 2;
      const up = i % 3;
      return { g: "ball", s: [0.07, 0.24, 0.025], at: [-2.45 + Math.cos(a) * (0.17 - up * 0.03), 0.66 + up * 0.17, -0.1 + Math.sin(a) * (0.17 - up * 0.03)], r: [Math.sin(a) * 0.55, -a + Math.PI / 2, -Math.cos(a) * 0.55], c: i % 2 ? leaf : leafDark };
    });
    return [
      // Planta
      { g: "cyl", s: [0.2, 0.15, 0.36], at: [-2.45, 0.18, -0.1], c: p.paper },
      { g: "cyl", s: [0.18, 0.18, 0.02], at: [-2.45, 0.355, -0.1], c: woodDark },
      { g: "cyl", s: [0.018, 0.022, 0.5], at: [-2.45, 0.58, -0.1], c: woodDark },
      ...leaves,
      // Mueble del café bajo la ventana
      { g: "soft", s: [1.5, 0.72, 0.46], at: [2.15, 0.38, -2.72], c: p.paper },
      { g: "soft", s: [1.56, 0.05, 0.5], at: [2.15, 0.76, -2.71], c: wood },
      { s: [0.012, 0.6, 0.01], at: [2.15, 0.38, -2.485], c: steel },
      { s: [0.02, 0.16, 0.02], at: [2.06, 0.5, -2.475], c: metal },
      { s: [0.02, 0.16, 0.02], at: [2.24, 0.5, -2.475], c: metal },
      // Cafetera
      { g: "soft", s: [0.34, 0.1, 0.32], at: [1.7, 0.83, -2.7], c: p.ink },
      { g: "soft", s: [0.34, 0.42, 0.13], at: [1.7, 1.0, -2.8], c: p.ink },
      { g: "soft", s: [0.34, 0.13, 0.32], at: [1.7, 1.2, -2.7], c: p.rose },
      { g: "cyl", s: [0.05, 0.045, 0.1], at: [1.7, 0.93, -2.64], c: p.paper },
      { g: "cyl", s: [0.045, 0.04, 0.09], at: [2.3, 0.83, -2.66], c: p.gold },
      { g: "cyl", s: [0.045, 0.04, 0.09], at: [2.44, 0.83, -2.72], c: p.cobalt },
      { g: "cyl", s: [0.045, 0.04, 0.09], at: [2.58, 0.83, -2.64], c: p.mint },
      // Marco de la puerta, su ventanita y el cartel de la sala
      { s: [0.07, 1.9, 0.09], at: [-2.965, 0.95, 0.83], c: woodDark },
      { s: [0.07, 1.9, 0.09], at: [-2.965, 0.95, 1.87], c: woodDark },
      { s: [0.07, 0.09, 1.13], at: [-2.965, 1.9, 1.35], c: woodDark },
      { s: [0.02, 0.7, 0.2], at: [-2.965, 1.3, 1.12], c: p.window },
      { g: "soft", s: [0.03, 0.16, 0.24], at: [-2.985, 1.45, 2.12], c: p.cobalt },
      // Marco del tablero
      { g: "soft", s: [0.04, 0.96, 1.4], at: [-2.985, 1.62, -1.72], c: wood },
      // Zócalos y listones de madera detrás de la pantalla
      { s: [6, 0.1, 0.03], at: [0, 0.05, -2.985], c: woodDark },
      { s: [0.03, 0.1, 6], at: [-2.985, 0.05, 0], c: woodDark },
      ...Array.from({ length: 26 }, (_, i): Part => ({ s: [0.05, 2.1, 0.025], at: [-1.4 + i * 0.1, 1.15, -2.985], c: wood })),
      // Sillas de quienes te hablan
      ...chair(-2.5, -1.7, Math.PI / 2, seat, metal),
      ...chair(2.34, 1.24, -Math.PI * 0.73, seat, metal),
      // Tu silla: del lado de la pantalla, donde no tapa la mesa
      ...chair(0.72, -0.82, 0.46, seat, metal),
      ...chair(GUEST[0] + 0.04, GUEST[2] - 0.02, -Math.PI / 2, seat, metal),
    ];
  }, [p, wood, woodDark, metal, steel, seat]);

  const ceiling = useMemo<Part[]>(() => [
    { s: [6.24, 0.5, 0.12], at: [0, 2.45, -3.06], c: p.wall },
    { s: [6.24, 0.5, 0.12], at: [0, 2.45, 3.06], c: p.wall },
    { s: [0.12, 0.5, 6.24], at: [-3.06, 2.45, 0], c: p.wallSide },
    { s: [0.12, 0.5, 6.24], at: [3.06, 2.45, 0], c: p.wallSide },
    // Moldura donde la pared se une con el tramo de arriba
    { s: [6.1, 0.06, 0.03], at: [0, 2.2, -2.985], c: p.paper },
    { s: [6.1, 0.06, 0.03], at: [0, 2.2, 2.985], c: p.paper },
    { s: [0.03, 0.06, 6.1], at: [-2.985, 2.2, 0], c: p.paper },
    { s: [0.03, 0.06, 6.1], at: [2.985, 2.2, 0], c: p.paper },
    // Cuadros en las paredes que solo existen en primera persona
    { g: "soft", s: [0.04, 0.72, 0.56], at: [2.985, 1.5, 0.75], c: wood },
    { s: [0.01, 0.62, 0.46], at: [2.962, 1.5, 0.75], c: p.paper },
    { s: [0.008, 0.26, 0.46], at: [2.955, 1.32, 0.75], c: p.cobalt },
    { g: "cyl", s: [0.1, 0.1, 0.006], at: [2.953, 1.6, 0.82], r: [0, 0, Math.PI / 2], c: p.gold },
    { g: "soft", s: [0.56, 0.72, 0.04], at: [1.85, 1.5, 2.985], c: wood },
    { s: [0.46, 0.62, 0.01], at: [1.85, 1.5, 2.962], c: p.paper },
    { g: "cyl", s: [0.14, 0.14, 0.006], at: [1.79, 1.56, 2.955], r: [Math.PI / 2, 0, 0], c: p.rose },
    { g: "cyl", s: [0.1, 0.1, 0.006], at: [1.93, 1.4, 2.95], r: [Math.PI / 2, 0, 0], c: p.mint },
    // Lámparas colgantes sobre la mesa
    ...[-0.38, 0.38].flatMap((d): Part[] => [
      { g: "cyl", s: [0.008, 0.008, 0.6], at: [TABLE.at[0] + d * 0.7, 2.42, TABLE.at[2] - d * 0.7], c: metal },
      { g: "cyl", s: [0.05, 0.17, 0.16], at: [TABLE.at[0] + d * 0.7, 2.05, TABLE.at[2] - d * 0.7], c: p.gold },
    ]),
  ], [p, wood, metal]);

  return (
    <group>
      {/* De noche la sala está encendida: luz cálida sobre la mesa y el escritorio */}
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
      <mesh position={[2.15, 1.42, -2.955]}>
        <planeGeometry args={[1.02, 0.77]} />
        <meshBasicMaterial map={view} />
      </mesh>
      <mesh position={[-2.98, 1.72, 0.25]} rotation={[0, Math.PI / 2, 0]}>
        <circleGeometry args={[0.24, 32]} />
        <meshBasicMaterial map={clock} transparent />
      </mesh>

      <mesh position={[-2.96, 1.62, -1.72]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[1.3, 0.87]} />
        <meshBasicMaterial map={notes} />
      </mesh>

      <Station k="phrases" onSelect={pick}>
        <Model parts={screenParts} position={[-0.15, 1.45, -2.93]} cast={false} />
        <mesh position={[-0.15, 1.45, -2.885]}>
          <planeGeometry args={[2.02, 1.14]} />
          <meshBasicMaterial map={slide} />
        </mesh>
      </Station>
      <Station k="quiz" onSelect={pick}>
        <Model parts={deskParts} position={DESK.at} rotationY={DESK.r} />
      </Station>
      <Station k="dialogue" onSelect={pick}>
        <Model parts={tableParts} position={TABLE.at} rotationY={TABLE.r} />
        <Npc p={p} look={LOOK_EXTRA} seated position={GUEST} faceTo={exploring ? [0.4, 1.3, 2.4] : [0.7, 1, 0.2]} accent={p.gold} />
      </Station>
      <Model parts={decorParts} />

      {fp && (
        <group>
          <Model parts={ceiling} cast={false} />
          <mesh position={[0, 2.7, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[6.2, 6.2]} />
            <meshBasicMaterial color={tone(night ? "#30376f" : "#e6eafb")} />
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
