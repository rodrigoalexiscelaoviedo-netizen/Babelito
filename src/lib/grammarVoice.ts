/**
 * Gramática sin teclado: cada lección se practica armando frases con fichas y
 * diciendo frases en voz alta (drills orales). La IA prepara transformaciones
 * cortas sobre la regla ("pasalo a negativo", "decilo en pasado"); si no
 * responde, se usan las frases de ejemplo de la lección para traducir en voz alta.
 * Ver docs/DISENO-sesion-de-voz.md (fase 2).
 */
import { askCoach } from "./claude";
import { tryParseAiJson } from "./json";
import type { GrammarLesson } from "./grammarLessons";
import { hashSeed, heardRatio, normalizeAnswer, seededRandom, shuffle, tokenize } from "./voiceSession";

export interface BuildItem {
  target: string;
  es: string;
  tiles: string[];
}

export interface OralItem {
  /** Qué hacer, en español ("Decilo en negativo"). */
  taskEs: string;
  /** Lo que se ve y se oye: la frase a transformar, o la frase en español. */
  cue: string;
  /** Si el cue se lee en voz alta (en el idioma que se aprende). */
  cueSpoken: boolean;
  /** La respuesta modelo. */
  answer: string;
}

/** Un ejemplo sirve para armar si tiene entre 3 y 10 palabras. */
function buildable(en: string): boolean {
  const n = tokenize(en).length;
  return n >= 3 && n <= 10;
}

/** Fichas mezcladas que nunca quedan en el orden correcto. */
export function scramble(target: string, rand: () => number): string[] {
  const words = tokenize(target);
  for (let i = 0; i < 6; i++) {
    const s = shuffle(words, rand);
    if (normalizeAnswer(s.join(" ")) !== normalizeAnswer(target)) return s;
  }
  return [...words.slice(1), words[0]];
}

/** Dos frases para armar, de reglas distintas cuando se puede. */
export function buildItems(lesson: GrammarLesson, seed: string, count = 2): BuildItem[] {
  const rand = seededRandom(hashSeed(`${seed}:${lesson.id}:build`));
  const perRule = lesson.rules.map((r) => shuffle(r.examples.filter((e) => buildable(e.en)), rand));
  const out: BuildItem[] = [];
  for (let round = 0; out.length < count && round < 4; round++) {
    for (const exs of perRule) {
      const ex = exs[round];
      if (ex && out.length < count && !out.some((o) => o.target === ex.en)) {
        out.push({ target: ex.en, es: ex.es, tiles: scramble(ex.en, rand) });
      }
    }
  }
  return out;
}

/** Sin IA: traducir en voz alta los ejemplos que no se usaron para armar. */
export function fallbackOral(lesson: GrammarLesson, used: string[], taskEs: string, count = 3): OralItem[] {
  const all = lesson.rules.flatMap((r) => r.examples).filter((e) => e.es && !used.includes(e.en));
  const pool = all.length >= count ? all : lesson.rules.flatMap((r) => r.examples);
  return pool.slice(0, count).map((e) => ({ taskEs, cue: e.es.replace(/\s*\(.*$/, ""), cueSpoken: false, answer: e.en.replace(/\s*\(.*$/, "") }));
}

const str = (v: unknown, max = 200): string => (typeof v === "string" ? v.trim().slice(0, max) : "");

export function normalizeOral(raw: unknown): OralItem[] {
  const list = (raw as { items?: unknown })?.items;
  if (!Array.isArray(list)) return [];
  return list
    .map((v) => {
      const r = (v ?? {}) as Record<string, unknown>;
      return { taskEs: str(r.task_es, 90), cue: str(r.cue), cueSpoken: r.cue_spoken !== false, answer: str(r.answer) };
    })
    .filter((i) => i.taskEs && i.cue && i.answer && normalizeAnswer(i.cue) !== normalizeAnswer(i.answer))
    .slice(0, 4);
}

const LANG = { en: "English", ca: "Catalan" } as const;

export async function prepareOral(opts: { lesson: GrammarLesson; lang: "en" | "ca"; level: string }): Promise<OralItem[]> {
  const { lesson } = opts;
  const language = LANG[opts.lang];
  const rules = lesson.rules.map((r) => `- ${r.title}: ${r.body} e.g. ${r.examples.map((e) => e.en).join(" / ")}`).join("\n");
  const system = `You write quick ORAL grammar drills for a Spanish speaker learning ${language} at CEFR level ${opts.level}. The learner answers OUT LOUD, so every answer must be one short sentence (max 10 words) with a single clearly right answer.
Respond ONLY with JSON, no markdown: {"items":[{"task_es":"...","cue":"...","cue_spoken":true,"answer":"..."}]}
Write exactly 4 items. Each one must hinge on the lesson's rule: the learner gets it right only by applying that rule. Never test other grammar (do not ask to change tense unless the lesson is about tenses). Mix these types:
- transformation (only when the lesson's rule is about a change, e.g. negatives, questions, tenses): "task_es" like "Decilo en negativo" / "Hacé la pregunta"; "cue" is a ${language} sentence; "cue_spoken": true.
- complete or fix: "task_es" like "Corregí el error"; "cue" is a ${language} sentence with the typical Spanish-speaker mistake; "cue_spoken": false.
- say it: "task_es": "Decilo en ${opts.lang === "en" ? "inglés" : "catalán"}"; "cue" is the sentence in neutral Spanish; "cue_spoken": false.
At least two items must be "complete or fix" or "say it". "task_es" in neutral Spanish, max 6 words. Simple vocabulary for the level. Never reuse the lesson's example sentences.`;
  const user = `Lesson: ${lesson.title}\n${lesson.summary}\n${rules}`;
  const raw = await askCoach({ system, messages: [{ role: "user", content: user }], json: true, maxTokens: 600, temperature: 0.7 });
  return normalizeOral(tryParseAiJson<unknown>(raw));
}

export interface OralVerdict {
  ok: boolean;
  better: string;
  tipEs: string;
}

/** Si se oyó casi exacta la respuesta modelo, no hace falta preguntarle a la IA. */
export function quickOral(transcript: string, answer: string): boolean {
  return heardRatio(transcript, answer) >= 0.85;
}

export function normalizeOralVerdict(raw: unknown, answer: string): OralVerdict | null {
  const r = raw as Record<string, unknown> | null;
  if (!r || typeof r !== "object" || typeof r.ok !== "boolean") return null;
  return { ok: r.ok, better: str(r.better) || answer, tipEs: str(r.tip_es) };
}

export async function judgeOral(opts: {
  lang: "en" | "ca";
  level: string;
  lessonTitle: string;
  item: OralItem;
  transcript: string;
}): Promise<OralVerdict> {
  const { item } = opts;
  if (quickOral(opts.transcript, item.answer)) return { ok: true, better: item.answer, tipEs: "" };
  const system = `You check an ORAL grammar drill for a Spanish speaker learning ${LANG[opts.lang]} (CEFR ${opts.level}), lesson "${opts.lessonTitle}".
A speech recognizer wrote down what they said: ignore punctuation, capitals and obvious recognition slips.
Accept any answer that does the task with correct grammar, even if the wording differs from the model.
Respond ONLY with JSON: {"ok": true|false, "better": "...", "tip_es": "..."}
- "better": the correct answer closest to what they said.
- "tip_es": one short kind tip in neutral Spanish (max 16 words) about the grammar point; empty if ok.`;
  const user = `Task: ${item.taskEs}\nCue: "${item.cue}"\nModel answer: "${item.answer}"\nLearner said: "${opts.transcript}"`;
  try {
    const raw = await askCoach({ system, messages: [{ role: "user", content: user }], json: true, maxTokens: 220, temperature: 0.2 });
    return normalizeOralVerdict(tryParseAiJson<unknown>(raw), item.answer) ?? { ok: false, better: item.answer, tipEs: "" };
  } catch {
    return { ok: heardRatio(opts.transcript, item.answer) >= 0.7, better: item.answer, tipEs: "" };
  }
}
