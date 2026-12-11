import type { Level } from "./types";
import type { Phrase, Situation } from "./situationsData";
import { SOUNDS, type MinimalPair } from "./soundsData";
import { DETECTIVE, type DetectiveItem } from "./detectiveData";
import { shuffle } from "./situations";

/** Juegos de la versión nueva. Lógica pura: se prueba sin pantalla. */
export type GameId = "builder" | "speed" | "pairs" | "detective";

const RANK: Record<string, number> = { A1: 0, A2: 1, B1: 2, B2: 3, C1: 4 };

/** Situaciones hasta tu nivel (las de tu piso y las de abajo). */
export function situationsUpTo(all: Situation[], level: Level | null | undefined): Situation[] {
  const max = RANK[level ?? "A1"] ?? 0;
  const list = all.filter((s) => (RANK[s.level] ?? 0) <= max);
  return list.length ? list : all;
}

/** Separa una frase en palabras para los ladrillos (la puntuación queda pegada). */
export function tokenize(sentence: string): string[] {
  return sentence.trim().split(/\s+/).filter(Boolean);
}

export interface BuilderRound {
  phrase: Phrase;
  /** Palabras en el orden correcto. */
  answer: string[];
  /** Las mismas palabras mezcladas (nunca en el orden correcto). */
  bricks: string[];
}

/** Rondas de "Construye la frase": frases de 4 a 10 palabras. */
export function builderRounds(situations: Situation[], n = 6, rng: () => number = Math.random): BuilderRound[] {
  const pool = situations
    .flatMap((s) => s.phrases)
    .filter((p) => {
      const k = tokenize(p.en).length;
      return k >= 4 && k <= 10;
    });
  return shuffle(pool, rng)
    .slice(0, n)
    .map((phrase) => {
      const answer = tokenize(phrase.en);
      let bricks = shuffle(answer, rng);
      for (let i = 0; i < 5 && bricks.join(" ") === answer.join(" "); i++) bricks = shuffle(answer, rng);
      if (bricks.join(" ") === answer.join(" ")) bricks = [...answer].reverse();
      return { phrase, answer, bricks };
    });
}

export interface ChoiceRound {
  prompt: string;
  options: string[];
  correct: number;
}

/** "60 segundos": ves la expresión en inglés y elegís qué significa. */
export function speedRounds(situations: Situation[], n = 40, rng: () => number = Math.random): ChoiceRound[] {
  // Palabras con palabras y frases con frases: si no, la respuesta se adivina por el largo.
  const dedupe = (list: Phrase[]) => [...new Map(list.map((p) => [p.en.toLowerCase(), p])).values()];
  const words = dedupe(situations.flatMap((s) => s.words));
  const phrases = dedupe(situations.flatMap((s) => s.phrases));
  const all = [...words.map((p) => ({ p, pool: words })), ...phrases.map((p) => ({ p, pool: phrases }))].filter((x) => x.pool.length >= 3);
  return shuffle(all, rng)
    .slice(0, n)
    .map(({ p, pool }) => {
      const wrong = shuffle(pool.filter((x) => x.es !== p.es), rng).slice(0, 2).map((x) => x.es);
      const options = shuffle([p.es, ...wrong], rng);
      return { prompt: p.en, options, correct: options.indexOf(p.es) };
    });
}

export interface PairRound {
  pair: MinimalPair;
  /** La palabra que suena: "a" o "b". */
  said: "a" | "b";
}

/** Pares mínimos: suena una de las dos palabras y elegís cuál. */
export function pairRounds(n = 10, rng: () => number = Math.random): PairRound[] {
  const pairs = SOUNDS.flatMap((s) => s.minimalPairs);
  return shuffle(pairs, rng)
    .slice(0, n)
    .map((pair) => ({ pair, said: rng() < 0.5 ? "a" : "b" }));
}

export function detectiveRounds(n = 6, rng: () => number = Math.random): DetectiveItem[] {
  return shuffle(DETECTIVE, rng).slice(0, n);
}

/** Estrellas según el porcentaje de aciertos. */
export function starsFor(percent: number): 0 | 1 | 2 | 3 {
  if (percent >= 90) return 3;
  if (percent >= 70) return 2;
  if (percent >= 40) return 1;
  return 0;
}

/** XP de una partida: 5 por jugar + 2 por acierto, con tope de 30. */
export function gameXp(correct: number): number {
  return Math.min(30, 5 + correct * 2);
}

/** Puntos de "60 segundos": el combo multiplica (x1, x2 desde 3 seguidas, x3 desde 6). */
export function comboMultiplier(streak: number): 1 | 2 | 3 {
  return streak >= 6 ? 3 : streak >= 3 ? 2 : 1;
}

const BEST_KEY = "babelito:game-best:";
export function bestScore(game: GameId): number {
  try {
    return Number(localStorage.getItem(BEST_KEY + game) ?? 0) || 0;
  } catch {
    return 0;
  }
}
/** Guarda el récord si lo supera. Devuelve true si es récord nuevo. */
export function saveBest(game: GameId, score: number): boolean {
  const prev = bestScore(game);
  if (score <= prev) return false;
  try {
    localStorage.setItem(BEST_KEY + game, String(score));
  } catch {
    /* sin almacenamiento */
  }
  return true;
}
