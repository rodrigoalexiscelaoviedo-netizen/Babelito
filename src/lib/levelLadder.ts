/**
 * Escalera de nivel: qué te falta para pasar al siguiente nivel.
 *
 * Usa los MISMOS criterios que la consolidación diaria (leveling.ts): precisión al
 * hablar, escucha y repaso, con el umbral de subida. Así
 * lo que se muestra es lo que realmente decide el nivel, no una promesa aparte.
 * Se suman metas de apoyo (situaciones y gramática) que ayudan a lograrlo.
 */
import {
  LEVELS,
  MAX_ABOVE_DIAGNOSED,
  MIN_LISTENING_14D,
  MIN_SESSIONS_7D,
  THRESHOLDS,
  combinedScore,
  levelIndex,
  loadLevelEvidence,
  partsOf,
  type LevelEvidence,
} from "./leveling";
import { loadProgress, isComplete, SITUATIONS } from "./situations";
import { loadGrammarScores } from "./grammarProgress";
import { QUIZ_PASS_PERCENT } from "./situations";
import type { Level } from "./types";

export interface LadderEvidence extends LevelEvidence {
  diagnosed: Level | null;
  situationsDone: number;
  grammarPassed: number;
}

export interface LadderGoal {
  id: string;
  label: string;
  hint: string;
  /** 0–100 */
  percent: number;
  /** Texto corto del valor actual, p. ej. "2/3" o "64%". */
  value: string;
  met: boolean;
  /** Meta que influye en el cálculo del nivel (true) o de apoyo (false). */
  counts: boolean;
}

export interface Ladder {
  current: Level;
  next: Level | null;
  rungs: Array<{ level: Level; state: "done" | "current" | "todo" }>;
  /** Puntaje combinado 0–100 (null si aún no hay evidencia). */
  readiness: number | null;
  /** Umbral para subir, 0–100. */
  needed: number;
  goals: LadderGoal[];
  message: string;
}

type Lang = "en" | "ca";

const COPY = {
  en: {
    sessions: (n: number) => `Have ${n} conversations this week`,
    sessionsHint: "Calls, chats and roleplays you finish. Your level only moves with recent evidence.",
    listening: "Understand what you hear",
    listeningHint: (n: number) => `Do at least ${n} listening rounds every two weeks.`,
    review: "Strengthen your review",
    reviewHint: "Review items regularly so words stay in memory.",
    convo: "Make fewer slips when you talk",
    convoHint: "Fewer than about 1.5 mistakes per session.",
    situations: "Complete 2 situation missions",
    situationsHint: "Real-life practice that builds confidence.",
    grammar: "Pass 2 grammar lessons",
    grammarHint: "Fix the habits your coach keeps noticing.",
    retest: (l: string) => `To move up to ${l}, take the level test again: this is as far as daily practice can take you.`,
    noData: "no data yet",
    top: "You are at the top level. Keep your skills sharp with situations and conversation.",
    noEvidence: "Practise a few times and your progress toward the next level will appear here.",
    ready: (l: string) => `You are ready for ${l}. Your level is re-checked every day.`,
    keepGoing: (n: number, l: string) => `Keep going — you need about ${n}% overall to reach ${l}.`,
  },
  ca: {
    sessions: (n: number) => `Fes ${n} converses aquesta setmana`,
    sessionsHint: "Trucades, xats i roleplays acabats. El teu nivell només es mou amb evidència recent.",
    listening: "Entén el que escoltes",
    listeningHint: (n: number) => `Fes com a mínim ${n} rondes d'escolta cada dues setmanes.`,
    review: "Reforça el repàs",
    reviewHint: "Repassa els elements sovint perquè les paraules es quedin a la memòria.",
    convo: "Fes menys errors quan parles",
    convoHint: "Menys d'uns 1,5 errors per sessió.",
    situations: "Completa 2 missions de situacions",
    situationsHint: "Pràctica de la vida real que dona confiança.",
    grammar: "Aprova 2 lliçons de gramàtica",
    grammarHint: "Corregeix els hàbits que el coach segueix detectant.",
    retest: (l: string) => `Per pujar a ${l}, repeteix la prova de nivell: fins aquí arriba la pràctica diària.`,
    noData: "encara sense dades",
    top: "Estàs al nivell més alt. Mantén les habilitats amb situacions i converses.",
    noEvidence: "Practica unes quantes vegades i el progrés cap al següent nivell apareixerà aquí.",
    ready: (l: string) => `Estàs preparat per a ${l}. El teu nivell es revisa cada dia.`,
    keepGoing: (n: number, l: string) => `Continua — necessites un ${n}% global per arribar a ${l}.`,
  },
};

const pct = (n: number) => Math.round(Math.min(1, Math.max(0, n)) * 100);

export function buildLadder(current: Level, e: LadderEvidence, lang: Lang = "en"): Ladder {
  const C = COPY[lang];
  const idx = Math.max(0, levelIndex(current));
  const next = idx < LEVELS.length - 1 ? LEVELS[idx + 1] : null;

  const parts = partsOf(e);
  const { review, conversation: convo, listening } = parts;
  const combined = combinedScore(parts);
  const enough = e.sessions7d >= MIN_SESSIONS_7D && e.listening14d >= MIN_LISTENING_14D;
  const capped = !!e.diagnosed && idx >= levelIndex(e.diagnosed) + MAX_ABOVE_DIAGNOSED;
  const needed = Math.round(THRESHOLDS.up * 100);

  const rungs = LEVELS.map((level, i) => ({
    level,
    state: i < idx ? ("done" as const) : i === idx ? ("current" as const) : ("todo" as const),
  }));

  const goals: LadderGoal[] = [];
  if (next) {
    goals.push(
      {
        id: "sessions",
        label: C.sessions(MIN_SESSIONS_7D),
        hint: C.sessionsHint,
        percent: pct(e.sessions7d / MIN_SESSIONS_7D),
        value: `${Math.min(e.sessions7d, MIN_SESSIONS_7D)}/${MIN_SESSIONS_7D}`,
        met: e.sessions7d >= MIN_SESSIONS_7D,
        counts: true,
      },
      {
        id: "listening",
        label: C.listening,
        hint: C.listeningHint(MIN_LISTENING_14D),
        percent: Math.min(pct(e.listening14d / MIN_LISTENING_14D), listening === null ? 0 : pct(listening / THRESHOLDS.up)),
        value: listening === null ? C.noData : e.listening14d < MIN_LISTENING_14D ? `${e.listening14d}/${MIN_LISTENING_14D}` : `${pct(listening)}%`,
        met: listening !== null && listening >= THRESHOLDS.up && e.listening14d >= MIN_LISTENING_14D,
        counts: true,
      },
      {
        id: "review",
        label: C.review,
        hint: C.reviewHint,
        percent: review === null ? 0 : pct(review / THRESHOLDS.up),
        value: review === null ? C.noData : `${pct(review)}%`,
        met: review !== null && review >= THRESHOLDS.up,
        counts: true,
      },
      {
        id: "conversation",
        label: C.convo,
        hint: C.convoHint,
        percent: convo === null ? 0 : pct(convo / THRESHOLDS.up),
        value: convo === null ? C.noData : `${pct(convo)}%`,
        met: convo !== null && convo >= THRESHOLDS.up,
        counts: true,
      },
      {
        id: "situations",
        label: C.situations,
        hint: C.situationsHint,
        percent: pct(e.situationsDone / 2),
        value: `${Math.min(e.situationsDone, 2)}/2`,
        met: e.situationsDone >= 2,
        counts: false,
      },
      {
        id: "grammar",
        label: C.grammar,
        hint: C.grammarHint,
        percent: pct(e.grammarPassed / 2),
        value: `${Math.min(e.grammarPassed, 2)}/2`,
        met: e.grammarPassed >= 2,
        counts: false,
      }
    );
  }

  let message: string;
  if (!next) message = C.top;
  else if (combined === null) message = C.noEvidence;
  else if (capped) message = C.retest(next);
  else if (combined * 100 >= needed && enough) message = C.ready(next);
  else message = C.keepGoing(needed, next);

  return { current, next, rungs, readiness: combined === null ? null : pct(combined), needed, goals, message };
}

/** Reúne la evidencia (mismas consultas que la consolidación diaria + progreso de situaciones y gramática). */
export async function loadLadderEvidence(userId: string, diagnosed: string | null): Promise<LadderEvidence> {
  const [evidence, progress, grammar] = await Promise.all([loadLevelEvidence(userId), loadProgress(userId), loadGrammarScores(userId)]);
  return {
    ...evidence,
    diagnosed: (LEVELS as string[]).includes(diagnosed ?? "") ? (diagnosed as Level) : null,
    situationsDone: SITUATIONS.filter((s) => isComplete(progress[s.id]?.steps)).length,
    grammarPassed: Object.values(grammar).filter((v) => v >= QUIZ_PASS_PERCENT).length,
  };
}
