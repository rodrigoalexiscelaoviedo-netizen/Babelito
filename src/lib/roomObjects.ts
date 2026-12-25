/**
 * Vocabulario de la sala: cada objeto que se ve en una situación tiene su
 * nombre en inglés y en catalán (lo que se aprende) y en castellano (la
 * ayuda). Lo usa el modo «Mirar alrededor», donde se tocan los objetos.
 */
import { KITS, FALLBACK, furnitureAt, type Kit } from "../components/v2/world/roomKits";
import type { PropName } from "../components/v2/world/props";

type V3 = [number, number, number];

export interface ObjectWord {
  en: string;
  ca: string;
  es: string;
}

type SetWord = "Screen" | "Laptop" | "Clock" | "Chair" | "Lamp" | "Coffee";

export const OBJECT_WORDS: Record<PropName | "Door" | "Window" | SetWord, ObjectWord> = {
  Counter: { en: "counter", ca: "taulell", es: "mostrador" },
  Board: { en: "board", ca: "pissarra", es: "pizarra" },
  Table: { en: "table", ca: "taula", es: "mesa" },
  Shelf: { en: "shelf", ca: "prestatge", es: "estante" },
  Sofa: { en: "sofa", ca: "sofà", es: "sofá" },
  Bed: { en: "bed", ca: "llit", es: "cama" },
  Machine: { en: "machine", ca: "màquina", es: "máquina" },
  Treadmill: { en: "treadmill", ca: "cinta de córrer", es: "cinta de correr" },
  Desk: { en: "desk", ca: "escriptori", es: "escritorio" },
  Plant: { en: "plant", ca: "planta", es: "planta" },
  Suitcase: { en: "suitcase", ca: "maleta", es: "maleta" },
  Boxes: { en: "boxes", ca: "capses", es: "cajas" },
  Dumbbells: { en: "dumbbells", ca: "peses", es: "pesas" },
  QueuePosts: { en: "queue", ca: "cua", es: "cola" },
  Sign: { en: "sign", ca: "rètol", es: "cartel" },
  Bench: { en: "bench", ca: "banc", es: "banco" },
  Door: { en: "door", ca: "porta", es: "puerta" },
  Window: { en: "window", ca: "finestra", es: "ventana" },
  Screen: { en: "screen", ca: "pantalla", es: "pantalla" },
  Laptop: { en: "laptop", ca: "portàtil", es: "portátil" },
  Clock: { en: "clock", ca: "rellotge", es: "reloj" },
  Chair: { en: "chair", ca: "cadira", es: "silla" },
  Lamp: { en: "lamp", ca: "làmpada", es: "lámpara" },
  Coffee: { en: "coffee machine", ca: "cafetera", es: "cafetera" },
};

export interface RoomFind {
  /** Clave única dentro de la sala. */
  key: string;
  word: ObjectWord;
  /** Centro del objeto (para la zona tocable). */
  at: V3;
  /** Tamaño de la zona tocable. */
  size: V3;
  /** Dónde flota la etiqueta. */
  label: V3;
}

const BIG: V3 = [1.1, 1.4, 1.1];

/** Salas con decorado propio (components/v2/world/roomSets.ts): sus objetos, uno por uno. */
const SET_FINDS: Record<string, RoomFind[]> = {
  "work-meetings": [
    { key: "screen", word: OBJECT_WORDS.Screen, at: [-0.15, 1.45, -2.85], size: [2.1, 1.2, 0.2], label: [-0.15, 2.2, -2.7] },
    { key: "window", word: OBJECT_WORDS.Window, at: [2.15, 1.5, -2.95], size: [1.1, 0.6, 0.1], label: [2.2, 2.0, -2.8] },
    { key: "coffee", word: OBJECT_WORDS.Coffee, at: [1.7, 1.02, -2.7], size: [0.5, 0.6, 0.45], label: [1.55, 1.5, -2.5] },
    { key: "table", word: OBJECT_WORDS.Table, at: [1.3, 0.55, 0.35], size: [1.3, 0.35, 1.3], label: [0.9, 0.62, 0.75] },
    { key: "laptop", word: OBJECT_WORDS.Laptop, at: [1.65, 0.86, 0.17], size: [0.45, 0.3, 0.45], label: [1.6, 1.28, 0.2] },
    { key: "chair", word: OBJECT_WORDS.Chair, at: [0.72, 0.5, -0.82], size: [0.55, 0.95, 0.55], label: [0.62, 1.12, -0.82] },
    { key: "desk", word: OBJECT_WORDS.Desk, at: [-1.6, 0.45, -1.7], size: [0.95, 0.75, 1.6], label: [-1.35, 0.55, -1.35] },
    { key: "lamp", word: OBJECT_WORDS.Lamp, at: [-1.78, 1.0, -2.28], size: [0.4, 0.55, 0.4], label: [-1.75, 1.5, -2.25] },
    { key: "clock", word: OBJECT_WORDS.Clock, at: [-2.95, 1.72, 0.25], size: [0.2, 0.6, 0.6], label: [-2.8, 2.18, 0.25] },
    { key: "plant", word: OBJECT_WORDS.Plant, at: [-2.45, 0.6, -0.1], size: [0.65, 1.2, 0.65], label: [-2.4, 1.38, -0.1] },
    { key: "door", word: OBJECT_WORDS.Door, at: [-2.95, 0.9, 1.35], size: [0.2, 1.8, 1.0], label: [-2.6, 2.05, 1.35] },
  ],
};

/** Los objetos que se pueden descubrir en una sala, sin repetir palabra. */
export function roomFinds(situationId: string): RoomFind[] {
  const own = SET_FINDS[situationId];
  if (own) return own;
  const kit: Kit = KITS[situationId] ?? FALLBACK;
  const q = furnitureAt(kit, "quiz").at;
  const d = furnitureAt(kit, "dialogue").at;
  const list: RoomFind[] = [
    { key: "board", word: OBJECT_WORDS.Board, at: [-0.15, 1.45, -2.85], size: [1.8, 1.1, 0.3], label: [-0.15, 2.25, -2.6] },
    { key: "quiz", word: OBJECT_WORDS[kit.quiz], at: [q[0], 0.6, q[2]], size: BIG, label: [q[0], 1.75, q[2]] },
    { key: "dialogue", word: OBJECT_WORDS[kit.dialogue], at: [d[0], 0.5, d[2]], size: BIG, label: [d[0], 1.55, d[2]] },
    { key: "window", word: OBJECT_WORDS.Window, at: [2.15, 1.35, -2.95], size: [1.2, 0.95, 0.2], label: [2.15, 2.0, -2.7] },
    { key: "door", word: OBJECT_WORDS.Door, at: [-2.95, 0.9, 1.35], size: [0.2, 1.8, 1.0], label: [-2.6, 2.05, 1.35] },
    ...kit.decor.map((x, i): RoomFind => ({ key: `decor${i}`, word: OBJECT_WORDS[x.k], at: [x.at[0], 0.9, x.at[2]], size: [0.9, 1.8, 0.9], label: [x.at[0], 1.95, x.at[2]] })),
  ];
  const seen = new Set<string>();
  return list.filter((f) => (seen.has(f.word.en) ? false : (seen.add(f.word.en), true)));
}

/** La palabra en el idioma que se aprende. */
export function targetWord(w: ObjectWord, learning?: string | null): string {
  return learning === "ca" ? w.ca : w.en;
}

/** Orden del desafío «encuéntralo»: todos, barajados con una semilla fija. */
export function challengeOrder<T>(items: T[], seed: number): T[] {
  const out = [...items];
  let s = seed || 1;
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
