import { describe, expect, it } from "vitest";
import {
  buildCorrect,
  buildSession,
  hashSeed,
  heardRatio,
  localVerdict,
  normalizeAnswer,
  normalizePrep,
  stripEllipsis,
  normalizeVerdict,
  sayPassed,
  seededRandom,
  sessionXp,
  shuffle,
  tokenize,
  type SessionInput,
} from "../lib/voiceSession";

const base: SessionInput = {
  seed: "user-1:2026-12-06",
  lang: "en",
  chunk: { english: "How's it going?", spanish: "¿Cómo va todo?" },
  distractors: ["Me da igual.", "¡Qué lástima!", "Me da igual."],
  word: "awkward",
  wordGloss: "incómodo",
};

describe("azar con semilla", () => {
  it("la misma semilla da la misma secuencia", () => {
    const a = seededRandom(hashSeed("x"));
    const b = seededRandom(hashSeed("x"));
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it("shuffle conserva los elementos", () => {
    const out = shuffle([1, 2, 3, 4, 5], seededRandom(7));
    expect([...out].sort()).toEqual([1, 2, 3, 4, 5]);
  });
});

describe("buildSession", () => {
  it("sin frase no hay sesión", () => {
    expect(buildSession({ ...base, chunk: null })).toEqual([]);
  });

  it("arma la sesión completa en inglés, en orden", () => {
    const kinds = buildSession(base).map((d) => d.kind);
    expect(kinds).toEqual(["meaning", "build", "say", "pair", "answer", "connected", "answer"]);
  });

  it("es estable durante el día", () => {
    expect(buildSession(base)).toEqual(buildSession(base));
  });

  it("en catalán no hay ejercicios de oído en inglés", () => {
    const kinds = buildSession({ ...base, lang: "ca" }).map((d) => d.kind);
    expect(kinds).not.toContain("pair");
    expect(kinds).not.toContain("connected");
  });

  it("sin palabra del día, una sola respuesta hablada", () => {
    const answers = buildSession({ ...base, word: null }).filter((d) => d.kind === "answer");
    expect(answers).toHaveLength(1);
  });

  it("el significado tiene la correcta y opciones sin repetir", () => {
    const d = buildSession(base).find((x) => x.kind === "meaning");
    if (d?.kind !== "meaning") throw new Error("falta el ejercicio de significado");
    expect(d.options[d.answer]).toBe("¿Cómo va todo?");
    expect(new Set(d.options).size).toBe(d.options.length);
  });

  it("sin traducciones de otras frases, se salta el significado", () => {
    const kinds = buildSession({ ...base, distractors: [] }).map((d) => d.kind);
    expect(kinds[0]).toBe("build");
  });

  it("las fichas nunca salen ya ordenadas", () => {
    for (let i = 0; i < 30; i++) {
      const d = buildSession({ ...base, seed: `s${i}`, chunk: { english: "See you later", spanish: "Nos vemos" } }).find((x) => x.kind === "build");
      if (d?.kind !== "build") throw new Error("falta armar");
      expect(d.tiles.join(" ")).not.toBe("See you later");
    }
  });

  it("frase de una sola palabra: no hay que armar", () => {
    const kinds = buildSession({ ...base, chunk: { english: "Cheers!", spanish: "¡Gracias!" } }).map((d) => d.kind);
    expect(kinds).not.toContain("build");
  });

  it("la habla encadenada incluye la forma escrita como respuesta", () => {
    const d = buildSession(base).find((x) => x.kind === "connected");
    if (d?.kind !== "connected") throw new Error("falta habla encadenada");
    expect(d.answer).toBeGreaterThanOrEqual(0);
    expect(d.audio).not.toBe(d.options[d.answer]);
  });
});

describe("armar y comparar", () => {
  it("tokenize conserva la puntuación pegada", () => {
    expect(tokenize("  How's it going? ")).toEqual(["How's", "it", "going?"]);
  });

  it("normalizeAnswer ignora mayúsculas, signos y apóstrofos curvos", () => {
    expect(normalizeAnswer("How’s IT going?!")).toBe("how's it going");
  });

  it("buildCorrect compara el orden", () => {
    expect(buildCorrect(["How's", "it", "going?"], "How's it going?")).toBe(true);
    expect(buildCorrect(["it", "How's", "going?"], "How's it going?")).toBe(false);
  });
});

describe("decirla", () => {
  it("heardRatio cuenta las palabras oídas", () => {
    expect(heardRatio("how's it going", "How's it going?")).toBe(1);
    expect(heardRatio("how's it", "How's it going?")).toBeCloseTo(2 / 3);
    expect(heardRatio("", "How's it going?")).toBe(0);
  });

  it("sayPassed usa el puntaje real si existe", () => {
    expect(sayPassed(0.6, 72)).toBe(true);
    expect(sayPassed(0.6, 40)).toBe(false);
    expect(sayPassed(0.3, 90)).toBe(false);
    expect(sayPassed(0.8, null)).toBe(true);
    expect(sayPassed(0.6, null)).toBe(false);
  });
});

describe("IA", () => {
  it("normalizePrep descarta una pronunciación que agrega palabras a la frase", () => {
    const raw = { sounds_like: "frómai póint ov vyú, wi shud recinsíder" };
    expect(normalizePrep(raw, "From my point of view...").soundsLike).toBe("");
    expect(normalizePrep({ sounds_like: "frómai póintov vyú" }, "From my point of view...").soundsLike).toBe("frómai póintov vyú");
    expect(stripEllipsis("From my point of view…")).toBe("From my point of view");
  });

  it("normalizePrep tolera basura y recorta", () => {
    expect(normalizePrep(null)).toEqual({ chunk: null, word: null, soundsLike: "" });
    const p = normalizePrep({ chunk: { question: "How are you?", question_es: "¿Cómo estás?", model: "Fine" }, word: { question: "" }, sounds_like: "jáu ar yu" });
    expect(p.chunk?.question).toBe("How are you?");
    expect(p.word).toBeNull();
    expect(p.soundsLike).toBe("jáu ar yu");
  });

  it("normalizeVerdict exige 'used' booleano y completa 'better'", () => {
    expect(normalizeVerdict({ ok: true }, "x")).toBeNull();
    expect(normalizeVerdict({ used: true, ok: true, better: "", tip_es: "" }, "Model.")).toEqual({ used: true, ok: true, better: "Model.", tipEs: "" });
  });

  it("localVerdict alcanza con oír la frase", () => {
    expect(localVerdict("well how's it going mate", "How's it going?", "M").used).toBe(true);
    expect(localVerdict("I am fine", "How's it going?", "M").used).toBe(false);
  });
});

describe("XP", () => {
  it("10 por terminar y hasta 10 por aciertos", () => {
    expect(sessionXp(0, 0)).toBe(0);
    expect(sessionXp(0, 5)).toBe(10);
    expect(sessionXp(5, 5)).toBe(20);
    expect(sessionXp(9, 5)).toBe(20);
  });
});
