/**
 * Vocabulario de la sala: cada objeto que se ve en una situación tiene su
 * nombre en inglés y en catalán (lo que se aprende) y en castellano (la
 * ayuda). Lo usa el modo «Mirar alrededor», donde se tocan los objetos.
 */
import { KITS, FALLBACK, furnitureAt, type Kit } from "../components/v2/world/roomKits";
import { SET_FINDS } from "./roomFindsData";
import { OBJECT_WORDS, type ObjectWord } from "./roomWords";

type V3 = [number, number, number];

export { OBJECT_WORDS };
export type { ObjectWord };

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
