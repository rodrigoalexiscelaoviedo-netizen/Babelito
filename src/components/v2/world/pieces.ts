import type { Part } from "./Model";
import type { WorldPalette } from "./palette";

/**
 * Muebles y objetos de las salas, como listas de piezas (las dibuja Model.tsx).
 * Todos se apoyan en y = 0 y miran a +z; `put` los coloca en su sitio.
 */
type V3 = [number, number, number];

export interface Ctx {
  p: WorldPalette;
  night: boolean;
  /** Color propio: de día y de noche, ya apagado según el progreso. */
  k: (day: string, night?: string) => string;
  wood: string;
  woodDark: string;
  metal: string;
  steel: string;
  white: string;
  cream: string;
}

export function put(parts: Part[], at: V3, ry = 0): Part[] {
  return parts.map((x) => ({ ...x, xf: [...(x.xf ?? []), [at[0], at[1], at[2], ry]] }));
}

const box = (s: V3, at: V3, c: string, r?: V3): Part => ({ s, at, c, r });
const soft = (s: V3, at: V3, c: string, r?: V3): Part => ({ g: "soft", s, at, c, r });
const cyl = (s: V3, at: V3, c: string, r?: V3): Part => ({ g: "cyl", s, at, c, r });
const ball = (s: V3, at: V3, c: string, r?: V3): Part => ({ g: "ball", s, at, c, r });
const times = <T,>(n: number, f: (i: number) => T | T[]): T[] => Array.from({ length: n }, (_, i) => f(i)).flat() as T[];

// ── Asientos ──
export const chair = (c: Ctx, col = c.p.cobaltDeep): Part[] => [
  soft([0.46, 0.09, 0.44], [0, 0.32, 0], col),
  soft([0.42, 0.5, 0.07], [0, 0.66, -0.23], col),
  cyl([0.03, 0.03, 0.26], [0, 0.16, 0], c.metal),
  cyl([0.05, 0.21, 0.05], [0, 0.035, 0], c.metal),
];
export const woodChair = (c: Ctx, col = c.wood): Part[] => [
  soft([0.42, 0.05, 0.42], [0, 0.33, 0], col),
  soft([0.42, 0.14, 0.04], [0, 0.78, -0.2], col),
  soft([0.42, 0.1, 0.04], [0, 0.58, -0.2], col),
  ...[-0.18, 0.18].flatMap((x) => [box([0.04, 0.84, 0.04], [x, 0.42, -0.2], c.woodDark), box([0.04, 0.32, 0.04], [x, 0.16, 0.18], c.woodDark)]),
];
export const stool = (c: Ctx, col = c.p.rose): Part[] => [cyl([0.17, 0.16, 0.07], [0, 0.6, 0], col), cyl([0.025, 0.025, 0.56], [0, 0.3, 0], c.metal), cyl([0.04, 0.19, 0.04], [0, 0.03, 0], c.metal)];
export const sofa = (c: Ctx, w = 1.3, col = c.p.cobalt): Part[] => [
  soft([w, 0.24, 0.62], [0, 0.2, 0], col),
  soft([w, 0.5, 0.18], [0, 0.5, -0.28], col),
  ...[-1, 1].map((s) => soft([0.16, 0.36, 0.64], [s * (w / 2 - 0.02), 0.32, 0], col)),
  ...[-1, 1].map((s) => cyl([0.03, 0.02, 0.1], [s * (w / 2 - 0.12), 0.05, 0.22], c.woodDark)),
];
export const cushion = (c: Ctx, col = c.p.gold): Part[] => [soft([0.3, 0.3, 0.12], [0, 0.15, 0], col, [-0.25, 0, 0.12])];
export const bench = (c: Ctx, w = 1.3, col = c.wood): Part[] => [
  ...[-0.13, 0, 0.13].map((z) => soft([w, 0.05, 0.11], [0, 0.4, z], col)),
  ...[0.58, 0.72].map((y) => soft([w, 0.11, 0.04], [0, y, -0.2], col)),
  ...[-1, 1].flatMap((s) => [box([0.05, 0.4, 0.38], [s * (w / 2 - 0.15), 0.2, 0], c.metal), box([0.05, 0.42, 0.05], [s * (w / 2 - 0.15), 0.58, -0.23], c.metal)]),
];
export const seats = (c: Ctx, n = 3, col = c.p.cobalt): Part[] => [
  box([n * 0.46, 0.05, 0.08], [0, 0.26, 0], c.metal),
  ...times(n, (i) => {
    const x = (i - (n - 1) / 2) * 0.46;
    return [soft([0.42, 0.07, 0.42], [x, 0.33, 0], col), soft([0.42, 0.44, 0.06], [x, 0.6, -0.21], col, [-0.12, 0, 0])];
  }),
  ...[-1, 1].map((s) => box([0.05, 0.26, 0.4], [s * (n * 0.23 - 0.15), 0.13, 0], c.metal)),
];
export const bed = (c: Ctx, col = c.p.cobalt, l = 1.7): Part[] => [
  soft([0.95, 0.22, l], [0, 0.2, 0], c.wood),
  soft([0.9, 0.16, l - 0.06], [0, 0.36, 0], c.white),
  soft([0.93, 0.1, l * 0.6], [0, 0.42, l * 0.17], col),
  soft([0.6, 0.12, 0.3], [0, 0.48, -l / 2 + 0.24], c.white),
  soft([0.98, 0.72, 0.07], [0, 0.38, -l / 2], c.woodDark),
];

// ── Mesas y mostradores ──
export const table = (c: Ctx, w = 1.45, d = 0.86, col = c.wood): Part[] => [
  soft([w, 0.07, d], [0, 0.7, 0], col),
  ...[-1, 1].map((s) => soft([0.14, 0.66, d * 0.58], [s * w * 0.29, 0.34, 0], c.metal)),
];
export const roundTable = (c: Ctx, r = 0.5, h = 0.72, col = c.wood): Part[] => [cyl([r, r - 0.02, 0.05], [0, h - 0.025, 0], col), cyl([0.04, 0.04, h - 0.06], [0, h / 2, 0], c.metal), cyl([0.06, r * 0.55, 0.05], [0, 0.035, 0], c.metal)];
export const lowTable = (c: Ctx, col = c.wood): Part[] => [soft([0.95, 0.06, 0.5], [0, 0.33, 0], col), ...[-1, 1].flatMap((s) => [-1, 1].map((z) => box([0.05, 0.32, 0.05], [s * 0.4, 0.16, z * 0.18], c.woodDark)))];
export const counter = (c: Ctx, col: string, w = 1.6, top = c.wood): Part[] => [
  soft([w, 0.78, 0.56], [0, 0.39, 0], col),
  soft([w + 0.12, 0.06, 0.68], [0, 0.8, 0], top),
  box([w - 0.2, 0.03, 0.01], [0, 0.6, 0.285], c.white),
  box([w - 0.06, 0.07, 0.5], [0, 0.04, 0.03], c.metal),
];
export const desk = (c: Ctx): Part[] => [
  soft([1.5, 0.07, 0.75], [0, 0.7, 0], c.wood),
  soft([0.4, 0.6, 0.6], [0.5, 0.35, 0], c.white),
  box([0.14, 0.02, 0.02], [0.5, 0.5, 0.31], c.metal),
  box([0.14, 0.02, 0.02], [0.5, 0.28, 0.31], c.metal),
  soft([0.06, 0.66, 0.6], [-0.68, 0.34, 0], c.metal),
];
export const cabinet = (c: Ctx, w = 1.5, h = 0.72, col = c.white): Part[] => [
  soft([w, h, 0.46], [0, h / 2 + 0.02, 0], col),
  soft([w + 0.06, 0.05, 0.5], [0, h + 0.04, 0.01], c.wood),
  box([0.012, h - 0.12, 0.01], [0, h / 2 + 0.02, 0.232], c.steel),
  ...[-0.09, 0.09].map((x) => box([0.02, 0.16, 0.02], [x, h * 0.68, 0.243], c.metal)),
];
export const shelves = (c: Ctx, w = 1.3, h = 1.5, fill: "books" | "boxes" | "bottles" | "folders" = "books"): Part[] => {
  const cols = [c.p.rose, c.p.gold, c.p.mint, c.p.cobalt, c.p.cobaltLight, c.cream];
  const rows = Math.round(h / 0.38);
  const step = (h - 0.1) / rows;
  return [
    ...[-1, 1].map((s) => soft([0.06, h, 0.34], [s * (w / 2), h / 2, 0], c.wood)),
    box([w, h, 0.02], [0, h / 2, -0.16], c.woodDark),
    ...times(rows + 1, (i) => box([w, 0.04, 0.33], [0, 0.06 + i * step, 0], c.wood)),
    ...times(rows, (r) => {
      const y = 0.08 + r * step;
      if (fill === "bottles") return times(6, (i) => put(bottle(c, cols[(i + r) % 4]), [(i - 2.5) * (w / 6.6), y, 0.02]).flat()).flat();
      if (fill === "boxes") return times(3, (i) => soft([w * 0.26, step * (0.5 + ((i + r) % 3) * 0.12), 0.26], [(i - 1) * w * 0.31, y + (step * (0.5 + ((i + r) % 3) * 0.12)) / 2, 0], (i + r) % 2 ? c.k("#c99a52", "#9d7a55") : c.k("#dcb26d", "#b08c62")));
      const n = fill === "folders" ? 7 : 11;
      return times(n, (i) => {
        if ((i * 5 + r * 3) % 9 === 0) return [];
        const hh = step * (fill === "folders" ? 0.72 : 0.55 + ((i * 7 + r) % 4) * 0.08);
        return [box([(w * 0.8) / n, hh, 0.22], [(i - (n - 1) / 2) * ((w * 0.9) / n), y + hh / 2, 0.02], cols[(i * 3 + r * 2) % cols.length])];
      });
    }),
  ];
};

// ── Objetos de mesa ──
export const monitor = (c: Ctx, on = c.p.cobaltLight): Part[] => [soft([0.44, 0.29, 0.03], [0, 0.245, 0], c.p.ink), box([0.4, 0.25, 0.01], [0, 0.245, 0.016], on), cyl([0.02, 0.09, 0.12], [0, 0.055, -0.01], c.p.ink)];
export const laptop = (c: Ctx, on = c.p.cobaltLight): Part[] => [soft([0.32, 0.018, 0.22], [0, 0.01, 0], c.steel), box([0.32, 0.21, 0.012], [0, 0.11, -0.13], c.steel), box([0.29, 0.18, 0.004], [0, 0.11, -0.122], on)];
export const mug = (c: Ctx, col = c.p.rose): Part[] => [cyl([0.045, 0.04, 0.09], [0, 0.045, 0], col), cyl([0.037, 0.037, 0.004], [0, 0.09, 0], c.k("#5b3a26")), box([0.03, 0.045, 0.012], [0.055, 0.045, 0], col)];
export const glass = (c: Ctx, drink = c.k("#a5324f")): Part[] => [cyl([0.045, 0.03, 0.08], [0, 0.15, 0], drink), cyl([0.007, 0.007, 0.1], [0, 0.06, 0], c.steel), cyl([0.035, 0.038, 0.008], [0, 0.006, 0], c.steel)];
export const tumbler = (c: Ctx): Part[] => [cyl([0.036, 0.03, 0.1], [0, 0.05, 0], c.k("#bfe0f5", "#9fbfe0"))];
export const bottle = (c: Ctx, col = c.p.mint): Part[] => [cyl([0.042, 0.042, 0.17], [0, 0.085, 0], col), cyl([0.014, 0.038, 0.06], [0, 0.2, 0], col), cyl([0.015, 0.015, 0.05], [0, 0.25, 0], c.p.gold), cyl([0.0435, 0.0435, 0.06], [0, 0.085, 0], c.cream)];
export const plate = (c: Ctx, food = true): Part[] => [
  cyl([0.15, 0.11, 0.018], [0, 0.01, 0], c.white),
  ...(food ? [ball([0.05, 0.03, 0.05], [-0.03, 0.03, 0.01], c.p.rose), ball([0.045, 0.025, 0.04], [0.045, 0.028, 0.03], c.p.grass), ball([0.04, 0.03, 0.04], [0.02, 0.03, -0.045], c.p.gold)] : []),
  box([0.012, 0.006, 0.17], [-0.2, 0.004, 0], c.steel),
  box([0.012, 0.006, 0.17], [0.2, 0.004, 0], c.steel),
];
export const candle = (c: Ctx): Part[] => [cyl([0.05, 0.06, 0.03], [0, 0.015, 0], c.p.gold), cyl([0.022, 0.022, 0.13], [0, 0.09, 0], c.cream), ball([0.012, 0.028, 0.012], [0, 0.18, 0], c.k("#ff9d2e", "#ffc23d"))];
export const flowers = (c: Ctx): Part[] => [
  cyl([0.05, 0.035, 0.15], [0, 0.075, 0], c.p.cobaltLight),
  ...times(5, (i) => {
    const a = i * 1.26;
    const x = Math.cos(a) * 0.06;
    const z = Math.sin(a) * 0.06;
    return [cyl([0.006, 0.006, 0.16], [x * 0.6, 0.2, z * 0.6], c.p.grassDeep), ball([0.04, 0.035, 0.04], [x, 0.3 + (i % 2) * 0.03, z], [c.p.rose, c.p.gold, c.white][i % 3])];
  }),
];
export const papers = (c: Ctx, top = c.white): Part[] => [box([0.2, 0.008, 0.27], [0, 0.004, 0], c.steel, [0, 0.2, 0]), box([0.2, 0.008, 0.27], [0.03, 0.012, 0.02], top, [0, -0.1, 0]), ...times(4, (i) => box([0.13 - (i % 2) * 0.03, 0.002, 0.012], [0.03, 0.017, -0.06 + i * 0.045], c.k("#aab2d6"), [0, -0.1, 0])), cyl([0.008, 0.008, 0.16], [0.19, 0.01, 0.02], c.p.cobalt, [Math.PI / 2, 0, 0.5])];
export const notebook = (c: Ctx, col = c.p.rose): Part[] => [soft([0.21, 0.02, 0.28], [0, 0.01, 0], col), box([0.19, 0.022, 0.26], [0.005, 0.013, 0], c.white)];
export const lamp = (c: Ctx, col = c.p.gold): Part[] => [cyl([0.08, 0.09, 0.02], [0, 0.01, 0], col), cyl([0.012, 0.012, 0.36], [0, 0.19, 0], col), cyl([0.05, 0.1, 0.12], [-0.05, 0.385, 0.04], col, [0.3, 0, 0.35])];
export const phone = (c: Ctx, col = c.p.rose): Part[] => [soft([0.26, 0.07, 0.22], [0, 0.035, 0], col, [0.12, 0, 0]), soft([0.3, 0.05, 0.07], [0, 0.115, -0.05], col), ...[-1, 1].map((s) => soft([0.08, 0.05, 0.09], [s * 0.12, 0.1, -0.05], col)), cyl([0.055, 0.055, 0.012], [0, 0.08, 0.045], c.white, [0.12, 0, 0])];
export const bell = (c: Ctx): Part[] => [cyl([0.075, 0.08, 0.02], [0, 0.01, 0], c.p.ink), ball([0.065, 0.055, 0.065], [0, 0.03, 0], c.p.gold), cyl([0.012, 0.012, 0.03], [0, 0.095, 0], c.p.ink)];
export const key = (c: Ctx): Part[] => [soft([0.09, 0.015, 0.15], [0.09, 0.01, 0], c.p.rose), cyl([0.035, 0.035, 0.012], [-0.03, 0.01, 0], c.p.gold), box([0.12, 0.012, 0.018], [-0.11, 0.01, 0], c.p.gold), box([0.015, 0.012, 0.04], [-0.16, 0.01, 0.02], c.p.gold)];
export const till = (c: Ctx): Part[] => [soft([0.4, 0.12, 0.34], [0, 0.06, 0], c.p.ink), soft([0.34, 0.1, 0.2], [0, 0.16, 0.02], c.steel, [0.3, 0, 0]), soft([0.24, 0.17, 0.03], [0, 0.3, -0.12], c.p.ink), box([0.2, 0.13, 0.01], [0, 0.3, -0.101], c.p.mint)];
export const calculator = (c: Ctx): Part[] => [soft([0.13, 0.025, 0.2], [0, 0.012, 0], c.p.ink), box([0.1, 0.004, 0.04], [0, 0.027, -0.06], c.p.mint), ...times(9, (i) => box([0.025, 0.006, 0.025], [((i % 3) - 1) * 0.034, 0.027, -0.01 + Math.floor(i / 3) * 0.036], c.white))];
export const camera = (c: Ctx): Part[] => [soft([0.2, 0.12, 0.08], [0, 0.06, 0], c.p.ink), cyl([0.045, 0.045, 0.07], [0, 0.06, 0.06], c.steel, [Math.PI / 2, 0, 0]), cyl([0.034, 0.034, 0.075], [0, 0.06, 0.06], c.p.cobaltLight, [Math.PI / 2, 0, 0]), box([0.06, 0.03, 0.05], [0, 0.13, 0], c.p.rose)];
export const headphones = (c: Ctx, col = c.p.rose): Part[] => [
  ...times(9, (i) => {
    const a = (i / 8) * Math.PI;
    return box([0.06, 0.022, 0.035], [Math.cos(a) * 0.1, 0.07 + Math.sin(a) * 0.12, 0], c.p.ink, [0, 0, a + Math.PI / 2]);
  }),
  ...[-1, 1].map((s) => cyl([0.05, 0.05, 0.04], [s * 0.1, 0.055, 0], col, [0, 0, Math.PI / 2])),
];
export const books = (c: Ctx): Part[] => [box([0.26, 0.05, 0.19], [0, 0.025, 0], c.p.cobalt), box([0.24, 0.04, 0.18], [0.01, 0.07, 0], c.p.rose, [0, 0.2, 0]), box([0.22, 0.045, 0.16], [-0.01, 0.112, 0], c.p.gold, [0, -0.15, 0])];
export const medicine = (c: Ctx): Part[] => [cyl([0.045, 0.045, 0.11], [0, 0.055, 0], c.k("#e88b3c", "#d0813f")), cyl([0.05, 0.05, 0.035], [0, 0.125, 0], c.white), box([0.13, 0.08, 0.05], [0.13, 0.04, 0.02], c.white), box([0.05, 0.016, 0.002], [0.13, 0.045, 0.046], c.p.rose), box([0.016, 0.05, 0.002], [0.13, 0.045, 0.046], c.p.rose)];
export const parcel = (c: Ctx, w = 0.36): Part[] => [soft([w, w * 0.62, w * 0.8], [0, w * 0.31, 0], c.k("#c99a52", "#a98459")), box([w * 0.16, w * 0.625, w * 0.81], [0, w * 0.312, 0], c.cream), box([w * 0.3, 0.004, w * 0.24], [w * 0.28, w * 0.624, w * 0.2], c.white)];
export const brochures = (c: Ctx): Part[] => times(3, (i) => [box([0.12, 0.17, 0.03], [(i - 1) * 0.15, 0.09, 0], [c.p.rose, c.p.gold, c.p.mint][i], [-0.25, 0, 0]), box([0.13, 0.06, 0.07], [(i - 1) * 0.15, 0.03, 0.02], c.steel)]);
export const coffee = (c: Ctx): Part[] => [soft([0.34, 0.1, 0.32], [0, 0.05, 0], c.p.ink), soft([0.34, 0.42, 0.13], [0, 0.22, -0.1], c.p.ink), soft([0.34, 0.13, 0.32], [0, 0.42, 0], c.p.rose), cyl([0.05, 0.045, 0.1], [0, 0.15, 0.06], c.white)];
export const clothes = (c: Ctx): Part[] => [c.p.cobaltLight, c.p.gold, c.p.rose].map((col, i) => soft([0.3, 0.05, 0.24], [0, 0.025 + i * 0.05, 0], col));
export const shoes = (c: Ctx, col = c.p.rose): Part[] => [-0.06, 0.06].flatMap((x) => [soft([0.085, 0.05, 0.22], [x, 0.035, 0], col), soft([0.08, 0.06, 0.1], [x, 0.08, -0.05], col), box([0.088, 0.018, 0.225], [x, 0.01, 0], c.white)]);
export const waterBottle = (c: Ctx, col = c.p.cobaltLight): Part[] => [cyl([0.04, 0.04, 0.18], [0, 0.09, 0], col), cyl([0.022, 0.03, 0.04], [0, 0.2, 0], c.p.ink)];

// ── De pie en el suelo ──
export const plant = (c: Ctx, pot = c.white): Part[] => [
  cyl([0.2, 0.15, 0.36], [0, 0.18, 0], pot),
  cyl([0.18, 0.18, 0.02], [0, 0.355, 0], c.woodDark),
  cyl([0.018, 0.022, 0.5], [0, 0.58, 0], c.woodDark),
  ...times(9, (i): Part => {
    const a = (i / 9) * Math.PI * 2;
    const up = i % 3;
    const d = 0.17 - up * 0.03;
    return ball([0.07, 0.24, 0.025], [Math.cos(a) * d, 0.66 + up * 0.17, Math.sin(a) * d], i % 2 ? c.p.grass : c.p.grassDeep, [Math.sin(a) * 0.55, -a + Math.PI / 2, -Math.cos(a) * 0.55]);
  }),
];
export const floorLamp = (c: Ctx, col = c.p.gold): Part[] => [cyl([0.15, 0.17, 0.03], [0, 0.015, 0], c.metal), cyl([0.014, 0.014, 1.35], [0, 0.69, 0], c.metal), cyl([0.12, 0.21, 0.26], [0, 1.44, 0], col)];
export const suitcase = (c: Ctx, col = c.p.rose): Part[] => [soft([0.42, 0.56, 0.24], [0, 0.34, 0], col), ...[-0.1, 0, 0.1].map((x) => box([0.02, 0.46, 0.25], [x, 0.34, 0], c.k("#1a1a2e"))), ...[-0.08, 0.08].map((x) => box([0.015, 0.26, 0.015], [x, 0.74, -0.08], c.steel)), box([0.18, 0.025, 0.03], [0, 0.87, -0.08], c.p.ink), ...[-0.15, 0.15].map((x) => cyl([0.035, 0.035, 0.03], [x, 0.035, 0], c.p.ink, [0, 0, Math.PI / 2]))];
export const backpack = (c: Ctx, col = c.p.gold): Part[] => [soft([0.34, 0.46, 0.2], [0, 0.23, 0], col), soft([0.26, 0.2, 0.08], [0, 0.15, 0.12], c.p.rose), soft([0.32, 0.13, 0.22], [0, 0.42, 0.01], c.woodDark), box([0.1, 0.03, 0.03], [0, 0.5, -0.04], c.woodDark)];
export const bag = (c: Ctx, col = c.p.gold): Part[] => [box([0.3, 0.32, 0.13], [0, 0.16, 0], col), box([0.27, 0.004, 0.1], [0, 0.321, 0], c.woodDark), box([0.16, 0.1, 0.004], [0, 0.16, 0.067], c.white), ...[-0.045, 0.045].flatMap((z) => [...[-0.06, 0.06].map((x) => box([0.01, 0.1, 0.01], [x, 0.365, z], c.woodDark)), box([0.13, 0.01, 0.01], [0, 0.415, z], c.woodDark)])];
export const boxes = (c: Ctx): Part[] => [...parcelBox(c, 0.6, 0.5), ...put(parcelBox(c, 0.48, 0.4), [0.04, 0.5, -0.02], 0.2), ...put(parcelBox(c, 0.46, 0.42), [0.6, 0, 0.08], -0.15)];
function parcelBox(c: Ctx, w: number, h: number): Part[] {
  return [soft([w, h, w], [0, h / 2, 0], c.k("#c99a52", "#a98459")), box([w * 0.14, h + 0.004, w + 0.004], [0, h / 2, 0], c.k("#e6c98f", "#c4a675"))];
}
export const trolley = (c: Ctx): Part[] => [soft([0.56, 0.05, 0.9], [0, 0.14, 0], c.steel), ...[-1, 1].flatMap((s) => [box([0.03, 0.9, 0.03], [s * 0.26, 0.55, -0.42], c.steel), ...[-0.35, 0.35].map((z) => cyl([0.06, 0.06, 0.04], [s * 0.22, 0.06, z], c.p.ink, [0, 0, Math.PI / 2]))]), soft([0.56, 0.04, 0.05], [0, 1.0, -0.42], c.p.rose), soft([0.46, 0.26, 0.6], [0, 0.3, 0.05], c.p.cobalt), soft([0.4, 0.2, 0.42], [0, 0.53, 0.02], c.p.gold)];
export const ticketMachine = (c: Ctx, col = c.p.cobalt): Part[] => [soft([0.78, 1.55, 0.5], [0, 0.78, 0], col), box([0.6, 0.46, 0.01], [0, 1.16, 0.255], c.p.ink), box([0.54, 0.4, 0.01], [0, 1.16, 0.26], c.k("#bfe8ff", "#8fc4ff")), ...times(3, (i) => box([0.42, 0.06, 0.006], [0, 1.28 - i * 0.11, 0.268], [c.p.gold, c.white, c.p.mint][i])), soft([0.46, 0.14, 0.05], [0, 0.52, 0.255], c.p.ink), box([0.2, 0.02, 0.02], [0, 0.8, 0.26], c.p.gold), box([0.14, 0.1, 0.02], [-0.24, 0.8, 0.255], c.steel)];
export const rack = (c: Ctx): Part[] => [
  ...[-0.68, 0.68].flatMap((x) => [cyl([0.018, 0.018, 1.3], [x, 0.65, 0], c.steel), box([0.05, 0.04, 0.46], [x, 0.02, 0], c.steel)]),
  cyl([0.016, 0.016, 1.38], [0, 1.28, 0], c.steel, [0, 0, Math.PI / 2]),
  ...times(8, (i) => {
    const col = [c.p.rose, c.p.cobaltLight, c.p.gold, c.white, c.p.mint][(i * 2) % 5];
    const x = -0.53 + i * 0.15;
    return [soft([0.07, 0.56, 0.36], [x, 0.94, 0], col), soft([0.065, 0.1, 0.5], [x, 1.16, 0], col)];
  }),
];
export const mirror = (c: Ctx): Part[] => [soft([0.56, 1.5, 0.05], [0, 0.8, 0], c.wood, [-0.06, 0, 0]), box([0.46, 1.38, 0.01], [0, 0.8, 0.03], c.k("#dff1ff", "#9db4ea"), [-0.06, 0, 0]), box([0.06, 0.9, 0.004], [-0.08, 0.95, 0.03], c.white, [-0.06, 0, 0.35])];
export const bin = (c: Ctx, col = c.p.mint): Part[] => [cyl([0.17, 0.14, 0.5], [0, 0.25, 0], col), cyl([0.18, 0.18, 0.04], [0, 0.51, 0], c.p.ink)];
export const posts = (c: Ctx, w = 1.2): Part[] => [
  ...[-1, 1].flatMap((s) => [cyl([0.028, 0.028, 0.66], [(s * w) / 2, 0.33, 0], c.p.gold), cyl([0.12, 0.14, 0.03], [(s * w) / 2, 0.015, 0], c.metal), ball([0.045, 0.045, 0.045], [(s * w) / 2, 0.68, 0], c.p.gold)]),
  ...times(8, (i) => {
    const t = (i + 0.5) / 8;
    return soft([w / 8 + 0.02, 0.05, 0.03], [(t - 0.5) * w, 0.6 - Math.sin(t * Math.PI) * 0.13, 0], c.p.rose, [0, 0, -Math.cos(t * Math.PI) * 0.33]);
  }),
];
export const cashMachine = (c: Ctx): Part[] => [soft([0.74, 1.5, 0.5], [0, 0.75, 0], c.steel), soft([0.76, 0.24, 0.52], [0, 1.4, 0], c.p.cobalt), box([0.4, 0.28, 0.01], [0, 1.08, 0.255], c.p.ink), box([0.35, 0.23, 0.01], [0, 1.08, 0.26], c.p.cobaltLight), soft([0.56, 0.05, 0.16], [0, 0.82, 0.28], c.p.ink), box([0.34, 0.06, 0.03], [0, 0.6, 0.25], c.p.ink), box([0.2, 0.05, 0.1], [0, 0.6, 0.29], c.p.grass)];
export const safe = (c: Ctx): Part[] => [soft([0.6, 0.66, 0.5], [0, 0.35, 0], c.metal), soft([0.48, 0.54, 0.04], [0, 0.35, 0.25], c.steel), cyl([0.09, 0.09, 0.05], [0.02, 0.38, 0.28], c.p.gold, [Math.PI / 2, 0, 0]), box([0.03, 0.18, 0.03], [0.17, 0.35, 0.28], c.p.ink)];
export const fridge = (c: Ctx, col = c.p.rose): Part[] => [soft([0.62, 1.45, 0.56], [0, 0.74, 0], col), box([0.6, 0.012, 0.01], [0, 1.0, 0.282], c.p.ink), box([0.025, 0.22, 0.03], [-0.23, 1.16, 0.29], c.steel), box([0.025, 0.34, 0.03], [-0.23, 0.76, 0.29], c.steel)];
export const sink = (c: Ctx): Part[] => [...cabinet(c, 0.95), soft([0.5, 0.03, 0.32], [0, 0.79, 0.02], c.steel), box([0.42, 0.01, 0.24], [0, 0.808, 0.02], c.metal), cyl([0.015, 0.015, 0.22], [0, 0.9, -0.16], c.steel), box([0.025, 0.025, 0.16], [0, 1.0, -0.09], c.steel)];
export const treadmill = (c: Ctx): Part[] => [soft([0.7, 0.14, 1.4], [0, 0.09, 0], c.p.ink), box([0.52, 0.01, 1.26], [0, 0.165, 0.03], c.metal), ...[-0.31, 0.31].flatMap((x) => [box([0.05, 0.98, 0.06], [x, 0.62, -0.58], c.steel, [0.12, 0, 0]), soft([0.05, 0.05, 0.5], [x, 0.92, -0.36], c.p.ink)]), soft([0.68, 0.3, 0.09], [0, 1.16, -0.6], c.p.mint, [-0.3, 0, 0]), box([0.4, 0.18, 0.01], [0, 1.17, -0.55], c.p.ink, [-0.3, 0, 0])];
export const dumbbell = (c: Ctx, col = c.p.rose): Part[] => [cyl([0.018, 0.018, 0.26], [0, 0.065, 0], c.steel, [0, 0, Math.PI / 2]), ...[-1, 1].map((s) => cyl([0.065, 0.065, 0.075], [s * 0.1, 0.065, 0], col, [0, 0, Math.PI / 2]))];
export const weightRack = (c: Ctx): Part[] => [...[-0.6, 0.6].map((x) => box([0.06, 0.8, 0.4], [x, 0.4, 0], c.metal)), ...[0.28, 0.7].flatMap((y, r) => [soft([1.24, 0.05, 0.36], [0, y, 0], c.metal), ...times(4, (i) => put(dumbbell(c, [c.p.rose, c.p.cobalt, c.p.gold, c.p.mint][(i + r) % 4]), [-0.42 + i * 0.28, y + 0.025, 0], Math.PI / 2))])];
export const gymBench = (c: Ctx): Part[] => [soft([0.34, 0.1, 1.1], [0, 0.42, 0], c.p.ink), ...[-0.4, 0.4].flatMap((z) => [box([0.05, 0.38, 0.05], [0, 0.2, z], c.steel), box([0.42, 0.04, 0.06], [0, 0.02, z], c.steel)])];
export const gymBall = (c: Ctx, col = c.p.cobaltLight): Part[] => [ball([0.32, 0.32, 0.32], [0, 0.32, 0], col)];
export const mat = (c: Ctx, col = c.p.rose): Part[] => [soft([0.62, 0.025, 1.3], [0, 0.013, 0], col)];
export const towel = (c: Ctx, col = c.white): Part[] => [soft([0.26, 0.05, 0.2], [0, 0.025, 0], col), soft([0.26, 0.05, 0.2], [0, 0.072, 0], c.p.cobaltLight)];
export const ladder = (c: Ctx): Part[] => [...[-1, 1].flatMap((s) => [box([0.045, 1.5, 0.05], [s * 0.2, 0.74, 0.16], c.p.gold, [-0.2, 0, 0]), box([0.04, 1.46, 0.04], [s * 0.2, 0.72, -0.16], c.steel, [0.2, 0, 0])]), ...times(5, (i) => box([0.4, 0.035, 0.08], [0, 0.24 + i * 0.27, 0.26 - i * 0.055], c.steel)), soft([0.46, 0.05, 0.2], [0, 1.47, 0], c.p.gold)];
export const paint = (c: Ctx, col = c.p.cobaltLight): Part[] => [cyl([0.13, 0.12, 0.24], [0, 0.12, 0], c.steel), cyl([0.12, 0.12, 0.01], [0, 0.243, 0], col), box([0.05, 0.16, 0.012], [-0.07, 0.2, 0.128], col), box([0.03, 0.22, 0.02], [0.06, 0.33, 0], c.wood, [0, 0, -0.5])];
export const guitar = (c: Ctx): Part[] => [cyl([0.17, 0.17, 0.09], [0, 0.2, 0], c.k("#c9803f", "#b0774c"), [Math.PI / 2 - 0.18, 0, 0]), cyl([0.13, 0.13, 0.09], [0, 0.4, -0.036], c.k("#c9803f", "#b0774c"), [Math.PI / 2 - 0.18, 0, 0]), cyl([0.05, 0.05, 0.095], [0, 0.31, -0.018], c.woodDark, [Math.PI / 2 - 0.18, 0, 0]), box([0.05, 0.56, 0.03], [0, 0.76, -0.08], c.woodDark, [-0.18, 0, 0]), soft([0.09, 0.14, 0.03], [0, 1.08, -0.14], c.woodDark, [-0.18, 0, 0])];
export const scales = (c: Ctx): Part[] => [soft([0.4, 0.08, 0.46], [0, 0.04, 0], c.white), box([0.05, 1.05, 0.05], [0, 0.58, -0.2], c.steel), cyl([0.15, 0.15, 0.06], [0, 1.16, -0.18], c.white, [Math.PI / 2, 0, 0]), box([0.012, 0.11, 0.01], [0.02, 1.19, -0.145], c.p.rose, [0, 0, -0.4])];
export const postcards = (c: Ctx): Part[] => [cyl([0.2, 0.22, 0.04], [0, 0.02, 0], c.metal), cyl([0.02, 0.02, 1.35], [0, 0.7, 0], c.steel), ...times(4, (r) => times(4, (i) => {
  const a = (i / 4) * Math.PI * 2 + 0.4;
  return box([0.19, 0.14, 0.015], [Math.sin(a) * 0.15, 0.55 + r * 0.22, Math.cos(a) * 0.15], [c.p.rose, c.p.gold, c.p.cobaltLight, c.p.mint, c.cream][(i * 2 + r) % 5], [0, a, 0]);
}))];
export const rug = (c: Ctx, col: string, w = 1.9, d = 1.3): Part[] => [soft([w, 0.02, d], [0, 0.014, 0], col), soft([w - 0.24, 0.022, d - 0.24], [0, 0.015, 0], c.cream), soft([w - 0.34, 0.024, d - 0.34], [0, 0.016, 0], col)];
export const picture = (c: Ctx, a: string, b: string): Part[] => [soft([0.56, 0.72, 0.04], [0, 0, 0], c.wood), box([0.46, 0.62, 0.01], [0, 0, 0.024], c.white), box([0.46, 0.26, 0.008], [0, -0.18, 0.029], a), cyl([0.1, 0.1, 0.006], [0.07, 0.12, 0.03], b, [Math.PI / 2, 0, 0])];
