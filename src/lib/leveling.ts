/**
 * Re-leveling continuo. Recalcula profiles.current_level una vez por día
 * (consolidación) a partir de la evidencia reciente.
 *
 * Regla (2026-12-25): el foco es hablar y escuchar, y nada cuenta como aprendido
 * por autoevaluación. Conversación 50% · Escucha 35% · Repaso 15%. Para SUBIR hace
 * falta evidencia reciente de habla y de escucha; el repaso solo no alcanza.
 *
 * Las funciones de scoring son puras (y tienen tests). El acceso a Supabase
 * está solo en consolidateLevel().
 */
import { supabase } from "./supabaseClient";
import { localDateISO } from "./dates";
import type { Level } from "./types";

export const LEVELS: Level[] = ["A1", "A2", "B1", "B2", "C1"];

export const WEIGHTS = { conversation: 0.5, listening: 0.35, review: 0.15 } as const;

/** Umbrales. Subir es más exigente que bajar: no queremos oscilar. */
export const THRESHOLDS = { up: 0.75, down: 0.35 } as const;

/** Conversaciones completas mínimas en 7 días para mover el nivel. */
export const MIN_SESSIONS_7D = 3;
/** Rondas de escucha mínimas en 14 días para poder subir. */
export const MIN_LISTENING_14D = 3;
export const LISTENING_WINDOW_DAYS = 14;
/** Escalones que se puede subir por encima del último test sin repetirlo. */
export const MAX_ABOVE_DIAGNOSED = 1;

const EASE_FLOOR = 1.3; // SM-2: ease mínimo
const EASE_BASELINE = 2.5; // ease inicial de un ítem nuevo
const EASE_CEIL = 2.8; // ease máximo (ver srs.ts)

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

export function levelIndex(level: Level | null | undefined): number {
  return level ? LEVELS.indexOf(level) : -1;
}

/**
 * Repaso: ease promedio de los ítems ya repasados. El ease inicial (2.5) es
 * neutral: 0.5. Antes valía 1.0 y una tarjeta recién creada ya daba nota máxima.
 */
export function reviewScore(avgEase: number | null): number | null {
  if (avgEase === null) return null;
  return avgEase <= EASE_BASELINE
    ? clamp01((avgEase - EASE_FLOOR) / (EASE_BASELINE - EASE_FLOOR)) / 2
    : clamp01(0.5 + (avgEase - EASE_BASELINE) / (EASE_CEIL - EASE_BASELINE) / 2);
}

/** Conversación: errores por sesión. 0 → 1.0, 6 o más → 0.0. */
export function conversationScore(errors: number, sessions: number): number | null {
  if (sessions === 0) return null;
  return clamp01(1 - errors / sessions / 6);
}

/** Escucha: aciertos sobre el total de las rondas recientes. */
export function listeningScore(rows: Array<{ correct: number; total: number }>): number | null {
  const total = rows.reduce((a, r) => a + r.total, 0);
  return total === 0 ? null : clamp01(rows.reduce((a, r) => a + r.correct, 0) / total);
}

export interface LevelParts {
  review: number | null;
  conversation: number | null;
  listening: number | null;
}

/** Promedio ponderado de los componentes disponibles (renormaliza los pesos). */
export function combinedScore(parts: LevelParts): number | null {
  let total = 0;
  let weight = 0;
  for (const key of ["review", "conversation", "listening"] as const) {
    const v = parts[key];
    if (v === null) continue;
    total += v * WEIGHTS[key];
    weight += WEIGHTS[key];
  }
  return weight === 0 ? null : total / weight;
}

export interface LevelDecision {
  level: Level;
  changed: boolean;
  score: number | null;
  reason: string;
}

/** Un escalón arriba, abajo o igual según el puntaje, sin salir de las cotas del último test. */
export function stepFor(current: Level, diagnosed: Level | null, score: number): -1 | 0 | 1 {
  const idx = levelIndex(current);
  const floor = diagnosed ? Math.max(0, levelIndex(diagnosed) - 1) : 0;
  const cap = diagnosed ? Math.min(LEVELS.length - 1, levelIndex(diagnosed) + MAX_ABOVE_DIAGNOSED) : LEVELS.length - 1;
  if (score >= THRESHOLDS.up && idx < cap) return 1;
  if (score <= THRESHOLDS.down && idx > floor) return -1;
  return 0;
}

/**
 * Decide el nivel nuevo. Reglas:
 * - Sin conversaciones suficientes o sin puntaje → no se mueve.
 * - Sin escucha suficiente → no sube (sí puede bajar).
 * - Se mueve como máximo UN escalón por consolidación.
 * - Nunca baja de diagnóstico−1 ni sube de diagnóstico+1: para ir más allá, se repite el test.
 */
export function decideLevel(input: {
  current: Level;
  diagnosed: Level | null;
  sessions7d: number;
  listening14d: number;
  parts: LevelParts;
}): LevelDecision {
  const { current, diagnosed, sessions7d, listening14d, parts } = input;
  const score = combinedScore(parts);
  const stay = (reason: string): LevelDecision => ({ level: current, changed: false, score, reason });

  if (sessions7d < MIN_SESSIONS_7D) return stay("pocas conversaciones recientes");
  if (score === null) return stay("sin evidencia");

  const idx = levelIndex(current);
  const step = stepFor(current, diagnosed, score);
  if (step === 1) {
    if (listening14d < MIN_LISTENING_14D) return stay("falta evidencia de escucha");
    return { level: LEVELS[idx + 1], changed: true, score, reason: "sube: buen desempeño sostenido" };
  }
  if (step === -1) {
    return { level: LEVELS[idx - 1], changed: true, score, reason: "baja: necesita reforzar la base" };
  }
  return stay("dentro del rango esperado");
}

export interface LevelEvidence {
  /** Conversaciones y roleplays completados en 7 días. */
  sessions7d: number;
  /** Errores de esas conversaciones (no los de textos ni pronunciación). */
  errors7d: number;
  avgEase: number | null;
  /** Rondas de escucha en 14 días. */
  listening14d: number;
  listeningAccuracy: number | null;
}

/** Evidencia reciente. La usan el cálculo y la escalera, para que muestren lo mismo. */
export async function loadLevelEvidence(userId: string): Promise<LevelEvidence> {
  const since = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const sinceListening = new Date(Date.now() - LISTENING_WINDOW_DAYS * 86_400_000).toISOString();
  const [{ data: sessions }, { data: errors }, { data: items }, { data: listening }] = await Promise.all([
    supabase.from("sessions").select("id").eq("user_id", userId).eq("completed", true).in("session_type", ["conversation", "roleplay"]).gte("created_at", since),
    supabase.from("errors").select("session_id").eq("user_id", userId).gte("created_at", since),
    supabase.from("review_items").select("ease").eq("user_id", userId).gt("reps", 0).limit(300),
    supabase.from("skill_attempts").select("correct, total").eq("user_id", userId).eq("skill", "listening").gte("created_at", sinceListening),
  ]);
  const ids = new Set((sessions ?? []).map((s: { id: string }) => s.id));
  const eases = (items ?? []).map((r: { ease: number }) => r.ease);
  const rounds = (listening ?? []) as Array<{ correct: number; total: number }>;
  return {
    sessions7d: ids.size,
    errors7d: (errors ?? []).filter((e: { session_id: string | null }) => e.session_id && ids.has(e.session_id)).length,
    avgEase: eases.length ? eases.reduce((a, b) => a + b, 0) / eases.length : null,
    listening14d: rounds.length,
    listeningAccuracy: listeningScore(rounds),
  };
}

export function partsOf(e: LevelEvidence): LevelParts {
  return {
    review: reviewScore(e.avgEase),
    conversation: conversationScore(e.errors7d, e.sessions7d),
    listening: e.listeningAccuracy,
  };
}

/**
 * Recalcula el nivel. Por defecto se hace una vez por día (al entrar a Inicio).
 * Al terminar una sesión se llama con `force: true` para que el nivel se actualice
 * con la práctica reciente, sin esperar al día siguiente.
 */
export async function consolidateLevel(
  profile: {
    id: string;
    current_level: Level | null;
    diagnosed_level: string | null;
    level_updated_on?: string | null;
  },
  opts: { force?: boolean } = {}
): Promise<{ changed: boolean; level: Level | null }> {
  const today = localDateISO();
  const current = (profile.current_level ?? "B1") as Level;
  if (!opts.force && profile.level_updated_on === today) return { changed: false, level: current };

  const evidence = await loadLevelEvidence(profile.id);
  const decision = decideLevel({
    current,
    diagnosed: (profile.diagnosed_level as Level | null) ?? null,
    sessions7d: evidence.sessions7d,
    listening14d: evidence.listening14d,
    parts: partsOf(evidence),
  });

  if (decision.changed) {
    await supabase.from("level_history").insert({
      user_id: profile.id,
      from_level: current,
      to_level: decision.level,
      score: decision.score,
      reason: decision.reason,
    });
  }

  await supabase
    .from("profiles")
    .update({
      current_level: decision.level,
      level_updated_on: today,
    })
    .eq("id", profile.id);

  return { changed: decision.changed, level: decision.level };
}
