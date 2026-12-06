import { describe, expect, it } from "vitest";
import { buildItems, fallbackOral, normalizeOral, normalizeOralVerdict, quickOral, scramble } from "../lib/grammarVoice";
import { GRAMMAR_LESSONS } from "../lib/grammarLessons";
import { normalizeAnswer, seededRandom } from "../lib/voiceSession";

const lesson = GRAMMAR_LESSONS[0];

describe("grammarVoice", () => {
  it("scramble never returns the right order and keeps the words", () => {
    const rand = seededRandom(1);
    for (let i = 0; i < 30; i++) {
      const s = scramble("He works in a bank.", rand);
      expect(normalizeAnswer(s.join(" "))).not.toBe(normalizeAnswer("He works in a bank."));
      expect([...s].sort()).toEqual(["He", "works", "in", "a", "bank."].sort());
    }
  });

  it("buildItems picks distinct buildable examples, stable per seed", () => {
    const a = buildItems(lesson, "x");
    expect(a).toHaveLength(2);
    expect(a[0].target).not.toBe(a[1].target);
    expect(buildItems(lesson, "x")).toEqual(a);
  });

  it("every lesson yields build items and oral fallback", () => {
    for (const l of GRAMMAR_LESSONS) {
      const b = buildItems(l, "s");
      expect(b.length).toBeGreaterThan(0);
      const o = fallbackOral(l, b.map((x) => x.target), "Decilo en inglés");
      expect(o.length).toBeGreaterThan(0);
      expect(o.every((i) => i.answer && i.cue && !i.cueSpoken)).toBe(true);
    }
  });

  it("normalizeOral filters bad items and caps at 4", () => {
    const items = normalizeOral({
      items: [
        { task_es: "Decilo en negativo", cue: "I like tea.", cue_spoken: true, answer: "I don't like tea." },
        { task_es: "x", cue: "same", answer: "same" },
        { task_es: "", cue: "a", answer: "b" },
        ...Array(5).fill({ task_es: "Hacé la pregunta", cue: "You work.", answer: "Do you work?" }),
      ],
    });
    expect(items).toHaveLength(4);
    expect(items[0]).toEqual({ taskEs: "Decilo en negativo", cue: "I like tea.", cueSpoken: true, answer: "I don't like tea." });
    expect(normalizeOral(null)).toEqual([]);
  });

  it("quickOral accepts near-exact answers", () => {
    expect(quickOral("i don't like tea", "I don't like tea.")).toBe(true);
    expect(quickOral("I like coffee", "I don't like tea.")).toBe(false);
  });

  it("normalizeOralVerdict needs a boolean ok", () => {
    expect(normalizeOralVerdict({ ok: "yes" }, "a")).toBeNull();
    expect(normalizeOralVerdict({ ok: false, tip_es: "Usá do" }, "A.")).toEqual({ ok: false, better: "A.", tipEs: "Usá do" });
  });
});
