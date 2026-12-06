/**
 * Sesión de voz del día: se escucha, se arma, se dice y se usa la frase del día,
 * sin escribir. Este módulo arma los ejercicios (puro, testeado) y habla con la IA
 * para la pregunta que invita a usar la frase y para juzgar la respuesta hablada.
 *
 * Métodos con respaldo: shadowing (repetir a la par de un nativo), pares mínimos
 * (oído para los errores típicos del hispanohablante) y habla encadenada.
 * Ver docs/DISENO-sesion-de-voz.md.
 */
import { askCoach } from "./claude";
import { tryParseAiJson } from "./json";
import { comparePhrases } from "./pronunciation";
import { SOUNDS, type MinimalPair } from "./soundsData";
import { PATTERNS } from "./linkingData";

// ── Azar con semilla: la sesión es la misma durante todo el día ──────────────────

export function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: readonly T[], rand: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// ── Ejercicios ──────────────────────────────────────────────────────────────────

export type Drill =
  /** Escuchar la frase y elegir qué significa. */
  | { kind: "meaning"; audio: string; options: string[]; answer: number }
  /** Escuchar y armar la frase tocando las palabras en orden. */
  | { kind: "build"; target: string; tiles: string[] }
  /** Repetir la frase en voz alta (shadowing). */
  | { kind: "say"; target: string }
  /** Distinguir dos palabras que el hispanohablante suele confundir. */
  | { kind: "pair"; pair: MinimalPair; play: "a" | "b"; soundName: string }
  /** Responder en voz alta una pregunta usando la frase o la palabra. */
  | { kind: "answer"; target: string; about: "chunk" | "word"; gloss: string }
  /** Oír habla rápida y elegir qué se dijo. */
  | { kind: "connected"; audio: string; options: string[]; answer: number; explanationEs: string };

export type DrillKind = Drill["kind"];

export interface SessionInput {
  seed: string;
  lang: "en" | "ca";
  chunk: { english: string; spanish: string } | null;
  /** Traducciones de otras frases, para las opciones incorrectas. */
  distractors: string[];
  word: string | null;
  wordGloss: string;
}

/** Separa en palabras para las fichas (conserva la puntuación pegada a la palabra). */
export function tokenize(phrase: string): string[] {
  return phrase.trim().split(/\s+/).filter(Boolean);
}

/** Comparación tolerante: mayúsculas, puntuación y apóstrofos curvos no cuentan. */
export function normalizeAnswer(s: string): string {
  return s
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^\p{L}\p{N}' ]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function buildCorrect(picked: string[], target: string): boolean {
  return normalizeAnswer(picked.join(" ")) === normalizeAnswer(target);
}

/**
 * Arma la lista de ejercicios del día. Sin frase no hay sesión: devuelve [].
 * Los ejercicios de oído (pares, habla encadenada) existen solo en inglés.
 */
export function buildSession(input: SessionInput): Drill[] {
  const { chunk } = input;
  if (!chunk?.english) return [];
  const rand = seededRandom(hashSeed(input.seed));
  const drills: Drill[] = [];

  // 1. Significado: la correcta y hasta dos de otras frases (sin repetir).
  const wrong = [...new Set(input.distractors.filter((d) => d && d !== chunk.spanish))];
  const picked = shuffle(wrong, rand).slice(0, 2);
  if (chunk.spanish && picked.length > 0) {
    const options = shuffle([chunk.spanish, ...picked], rand);
    drills.push({ kind: "meaning", audio: chunk.english, options, answer: options.indexOf(chunk.spanish) });
  }

  // 2. Armarla. Con una sola palabra no hay nada que ordenar.
  const words = tokenize(chunk.english);
  if (words.length >= 2) {
    let tiles = shuffle(words, rand);
    // Que no salga ya ordenada.
    if (tiles.join(" ") === words.join(" ")) tiles = [...words.slice(1), words[0]];
    drills.push({ kind: "build", target: chunk.english, tiles });
  }

  // 3. Decirla.
  drills.push({ kind: "say", target: chunk.english });

  // 4. Oído: un par mínimo (solo inglés).
  if (input.lang === "en") {
    const withPairs = SOUNDS.filter((s) => s.minimalPairs.length > 0);
    if (withPairs.length) {
      const sound = withPairs[Math.floor(rand() * withPairs.length)];
      const pair = sound.minimalPairs[Math.floor(rand() * sound.minimalPairs.length)];
      drills.push({ kind: "pair", pair, play: rand() < 0.5 ? "a" : "b", soundName: sound.name });
    }
  }

  // 5. Usarla en una respuesta propia.
  drills.push({ kind: "answer", target: chunk.english, about: "chunk", gloss: chunk.spanish });

  // 6. Habla encadenada (solo inglés).
  if (input.lang === "en" && PATTERNS.length) {
    const p = PATTERNS[Math.floor(rand() * PATTERNS.length)];
    const options = shuffle([p.written, ...p.distractors.slice(0, 2)], rand);
    drills.push({ kind: "connected", audio: p.spoken, options, answer: options.indexOf(p.written), explanationEs: p.explanationEs });
  }

  // 7. La palabra del día, en una respuesta propia.
  if (input.word) {
    drills.push({ kind: "answer", target: input.word, about: "word", gloss: input.wordGloss });
  }

  return drills;
}

// ── Decirla: ¿alcanza? ──────────────────────────────────────────────────────────

/** Proporción de palabras de la frase que el reconocimiento oyó (0–1). */
export function heardRatio(spoken: string, target: string): number {
  const cmp = comparePhrases(spoken, target);
  return cmp.tokens.length ? cmp.correct.length / cmp.tokens.length : 0;
}

/** Aprobado: el puntaje real de pronunciación, si hay; si no, cuánto se entendió. */
export function sayPassed(ratio: number, score: number | null): boolean {
  if (score !== null) return score >= 60 && ratio >= 0.5;
  return ratio >= 0.75;
}

// ── IA: preparar la pregunta y juzgar la respuesta ──────────────────────────────

export interface AnswerPrompt {
  question: string;
  questionEs: string;
  model: string;
}

export interface SessionPrep {
  chunk: AnswerPrompt | null;
  word: AnswerPrompt | null;
  /** Cómo suena la frase, escrita para un hispanohablante ("uát ar yu dúin"). */
  soundsLike: string;
}

const s = (v: unknown, max = 240): string => (typeof v === "string" ? v.trim().slice(0, max) : "");

function prompt(v: unknown): AnswerPrompt | null {
  const r = v as Record<string, unknown> | null;
  if (!r || typeof r !== "object") return null;
  const out = { question: s(r.question, 200), questionEs: s(r.question_es, 200), model: s(r.model, 200) };
  return out.question ? out : null;
}

/**
 * La pronunciación respelada tiene que ser la de la frase, ni una palabra más: si
 * la frase termina en "…", la IA tiende a completarla. Con más de una palabra de
 * sobra (los enlaces suelen unir palabras, no agregar) se descarta.
 */
export function normalizePrep(raw: unknown, phrase = ""): SessionPrep {
  const r = (raw ?? {}) as Record<string, unknown>;
  let soundsLike = s(r.sounds_like, 160);
  const target = tokenize(stripEllipsis(phrase)).length;
  if (target && tokenize(soundsLike).length > target + 1) soundsLike = "";
  return { chunk: prompt(r.chunk), word: prompt(r.word), soundsLike };
}

/** "From my point of view..." → "From my point of view" (los puntos suspensivos no se pronuncian). */
export function stripEllipsis(phrase: string): string {
  return phrase.replace(/\s*(\.\.\.|…)\s*$/u, "").trim();
}

const LANG_NAME = { en: "English", ca: "Catalan" } as const;

export async function prepareSession(opts: {
  lang: "en" | "ca";
  level: string;
  phrase: string;
  word: string | null;
}): Promise<SessionPrep> {
  const language = LANG_NAME[opts.lang];
  const system = `You write a tiny speaking exercise for a Spanish speaker learning ${language} at CEFR level ${opts.level}.
Respond ONLY with one JSON object, no markdown:
{
  "chunk": { "question": "...", "question_es": "...", "model": "..." },
  "word": { "question": "...", "question_es": "...", "model": "..." } or null,
  "sounds_like": "..."
}
Rules:
- "question": one short, friendly ${language} question a friend might ask, whose most natural answer uses the target. Never include the target in the question. Simple words for the level.
- "question_es": the same question in neutral Spanish.
- "model": one natural ${language} answer (max 14 words) that uses the target exactly.
- "sounds_like": ${opts.lang === "en" ? "how exactly the given phrase (only its words, never continue it) really sounds in fast natural speech, respelled with Spanish spelling for a Spanish speaker, with an accent mark on stressed syllables and words joined the way natives link them (e.g. \"How are you doing?\" → \"jáu ar yu dúin\")" : "an empty string"}.`;
  const user = `Phrase: "${stripEllipsis(opts.phrase)}"${opts.word ? `\nWord: "${opts.word}"` : "\nWord: none (return null for \"word\")"}`;
  const raw = await askCoach({ system, messages: [{ role: "user", content: user }], json: true, maxTokens: 500, temperature: 0.6 });
  return normalizePrep(tryParseAiJson<unknown>(raw), opts.phrase);
}

export interface AnswerVerdict {
  /** Usó la frase o la palabra (o una variante natural). */
  used: boolean;
  /** Se entiende y es correcta para el nivel. */
  ok: boolean;
  /** Su respuesta, corregida y natural, con el objetivo. */
  better: string;
  /** Un consejo corto en español (vacío si estuvo perfecta). */
  tipEs: string;
}

export function normalizeVerdict(raw: unknown, fallbackBetter: string): AnswerVerdict | null {
  const r = raw as Record<string, unknown> | null;
  if (!r || typeof r !== "object" || typeof r.used !== "boolean") return null;
  return {
    used: r.used,
    ok: r.ok === true,
    better: s(r.better, 240) || fallbackBetter,
    tipEs: s(r.tip_es, 200),
  };
}

/** Sin IA: alcanza con que se haya oído la frase (o casi toda). */
export function localVerdict(transcript: string, target: string, model: string): AnswerVerdict {
  const used = heardRatio(transcript, target) >= 0.7;
  return { used, ok: used, better: model || target, tipEs: "" };
}

export async function judgeAnswer(opts: {
  lang: "en" | "ca";
  level: string;
  question: string;
  target: string;
  transcript: string;
  model: string;
}): Promise<AnswerVerdict> {
  const language = LANG_NAME[opts.lang];
  const system = `You are a warm ${language} speaking coach for a Spanish speaker at CEFR level ${opts.level}.
The learner answered a question OUT LOUD; a speech recognizer wrote it down, so ignore punctuation, capitals and words that look like recognition mistakes.
They should use the target "${opts.target}" (small natural changes like tense or person are fine).
Respond ONLY with one JSON object, no markdown:
{"used": true|false, "ok": true|false, "better": "...", "tip_es": "..."}
- "used": they used the target or a natural variant.
- "ok": a listener would understand it and the grammar is right for the level.
- "better": THEIR idea said naturally in ${language}, using the target (max 18 words).
- "tip_es": one short, kind tip in neutral Spanish (max 18 words) about the most useful thing to fix; empty if it was natural.`;
  const user = `Question: "${opts.question}"\nLearner said: "${opts.transcript}"`;
  try {
    const raw = await askCoach({ system, messages: [{ role: "user", content: user }], json: true, maxTokens: 260, temperature: 0.3 });
    return normalizeVerdict(tryParseAiJson<unknown>(raw), opts.model) ?? localVerdict(opts.transcript, opts.target, opts.model);
  } catch {
    return localVerdict(opts.transcript, opts.target, opts.model);
  }
}

/** XP de la sesión: 10 por terminarla y hasta 10 más según los aciertos. */
export function sessionXp(correct: number, total: number): number {
  if (total <= 0) return 0;
  return 10 + Math.round((Math.max(0, Math.min(correct, total)) / total) * 10);
}

export function sessionRefKey(date: string): string {
  return `voice:${date}`;
}
