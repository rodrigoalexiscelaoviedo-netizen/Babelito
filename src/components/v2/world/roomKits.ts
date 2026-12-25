import type { PropName } from "./props";
import type { WorldPalette } from "./palette";
import type { StepKey } from "../../../lib/situations";

/* Datos puros de las salas (sin three), para poder usarlos fuera del 3D. */
type V3 = [number, number, number];

/**
 * Cada situación es una habitación de 6 × 6 con cuatro puestos fijos, uno por
 * paso: el cartel de palabras en la pared del fondo, el mostrador de
 * comprobar a la izquierda, el sitio de escuchar a la derecha y la puerta
 * donde espera la llamada del jefe. Lo que cambia entre situaciones son los
 * muebles y el color de acento.
 */
export interface Kit {
  quiz: PropName;
  dialogue: PropName;
  decor: { k: PropName; at: V3; r?: number }[];
  accent: keyof Pick<WorldPalette, "gold" | "rose" | "mint" | "cobalt" | "cobaltLight">;
}

const D1: V3 = [2.4, 0, -2.35];
const D2: V3 = [-2.3, 0, -0.1];

export const KITS: Record<string, Kit> = {
  "job-interview": { quiz: "Desk", dialogue: "Table", accent: "cobalt", decor: [{ k: "Shelf", at: D1 }, { k: "Plant", at: D2 }] },
  shopping: { quiz: "Counter", dialogue: "Shelf", accent: "rose", decor: [{ k: "Boxes", at: D1 }, { k: "Plant", at: D2 }] },
  transport: { quiz: "Machine", dialogue: "Bench", accent: "mint", decor: [{ k: "Sign", at: D1 }, { k: "Suitcase", at: D2 }] },
  airport: { quiz: "Counter", dialogue: "QueuePosts", accent: "cobaltLight", decor: [{ k: "Sign", at: D1 }, { k: "Suitcase", at: D2 }] },
  tourist: { quiz: "Sign", dialogue: "Bench", accent: "mint", decor: [{ k: "Plant", at: D1 }, { k: "Suitcase", at: D2 }] },
  restaurant: { quiz: "Counter", dialogue: "Table", accent: "rose", decor: [{ k: "Shelf", at: D1 }, { k: "Plant", at: D2 }] },
  hotel: { quiz: "Counter", dialogue: "Bed", accent: "gold", decor: [{ k: "Plant", at: D1 }, { k: "Suitcase", at: D2 }] },
  health: { quiz: "Desk", dialogue: "Bed", accent: "mint", decor: [{ k: "Shelf", at: D1 }, { k: "Plant", at: D2 }] },
  "making-friends": { quiz: "Table", dialogue: "Sofa", accent: "gold", decor: [{ k: "Shelf", at: D1 }, { k: "Plant", at: D2 }] },
  "phone-calls": { quiz: "Desk", dialogue: "Sofa", accent: "cobaltLight", decor: [{ k: "Plant", at: D1 }, { k: "Plant", at: D2 }] },
  "work-meetings": { quiz: "Desk", dialogue: "Table", accent: "cobalt", decor: [{ k: "Machine", at: D1 }, { k: "Plant", at: D2 }] },
  "renting-home": { quiz: "Table", dialogue: "Sofa", accent: "gold", decor: [{ k: "Boxes", at: D1 }, { k: "Plant", at: D2 }] },
  bank: { quiz: "Counter", dialogue: "QueuePosts", accent: "cobalt", decor: [{ k: "Machine", at: D1 }, { k: "Plant", at: D2 }] },
  gym: { quiz: "Treadmill", dialogue: "Dumbbells", accent: "mint", decor: [{ k: "Bench", at: D1 }, { k: "Plant", at: D2 }] },
  "moving-home": { quiz: "Boxes", dialogue: "Sofa", accent: "gold", decor: [{ k: "Boxes", at: D1 }, { k: "Plant", at: D2 }] },
  complaints: { quiz: "Counter", dialogue: "QueuePosts", accent: "rose", decor: [{ k: "Shelf", at: D1 }, { k: "Plant", at: D2 }] },
  "first-date": { quiz: "Counter", dialogue: "Table", accent: "rose", decor: [{ k: "Plant", at: D1 }, { k: "Plant", at: D2 }] },
  "remote-work": { quiz: "Desk", dialogue: "Sofa", accent: "cobaltLight", decor: [{ k: "Shelf", at: D1 }, { k: "Plant", at: D2 }] },
};
export const FALLBACK: Kit = { quiz: "Counter", dialogue: "Table", accent: "gold", decor: [{ k: "Plant", at: D1 }] };

/** Dónde está cada puesto: el mueble, el pin y el aro del suelo. */
export const STATIONS: Record<StepKey, { at: V3; pin: V3; ring: V3; r: number }> = {
  phrases: { at: [-0.15, 1.45, -2.9], pin: [-0.15, 2.45, -2.6], ring: [-0.15, 0.02, -2.2], r: 0 },
  quiz: { at: [-1.6, 0, -1.7], pin: [-1.6, 2.0, -1.7], ring: [-1.6, 0.02, -1.7], r: Math.PI / 2 },
  dialogue: { at: [1.3, 0, 0.35], pin: [1.3, 1.95, 0.35], ring: [1.3, 0.02, 0.35], r: -Math.PI / 4 },
  roleplay: { at: [-2.3, 0, 1.35], pin: [-2.3, 2.3, 1.35], ring: [-2.2, 0.02, 1.35], r: Math.PI / 2 },
};

/**
 * Dónde va el mueble de un puesto. Por defecto, entre tú y el personaje; los
 * altos o los que quedarían de canto se corren o se giran, porque en primera
 * persona le tapaban la cara a quien te habla.
 */
const QUIZ_ASIDE: V3 = [-2.5, 0, -2.5];
const PLACE: Partial<Record<"quiz" | "dialogue", Partial<Record<PropName, { at?: V3; r?: number }>>>> = {
  quiz: { Machine: { at: QUIZ_ASIDE }, Sign: { at: QUIZ_ASIDE }, Treadmill: { at: [-2.1, 0, -2.55] } },
  dialogue: { Table: { r: Math.PI / 4 }, QueuePosts: { r: Math.PI / 4 }, Shelf: { at: [2.65, 0, -0.1], r: -Math.PI / 2 } },
};

export function furnitureAt(kit: Kit, k: "quiz" | "dialogue"): { at: V3; r: number } {
  const own = PLACE[k]?.[kit[k]];
  return { at: own?.at ?? STATIONS[k].at, r: own?.r ?? STATIONS[k].r };
}
