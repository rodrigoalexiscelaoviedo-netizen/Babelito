import { describe, expect, it } from "vitest";
import {
  FLUENCY_INTRO_SECONDS,
  FLUENCY_ROUNDS,
  drillTheme,
  fluencyClock,
  fluencyInstruction,
  fluencyRoundEnds,
  liveSystemPrompt,
} from "../lib/liveSession";

describe("4/3/2 fluency clock", () => {
  it("round ends add intro, lengths and gaps", () => {
    const ends = fluencyRoundEnds();
    expect(ends).toHaveLength(FLUENCY_ROUNDS.length);
    expect(ends[0]).toBe(FLUENCY_INTRO_SECONDS + FLUENCY_ROUNDS[0]);
    expect(ends[1] - ends[0]).toBeGreaterThan(FLUENCY_ROUNDS[1]);
  });

  it("reports the current round and time left", () => {
    expect(fluencyClock(0)).toEqual({ round: 0, left: fluencyRoundEnds()[0] });
    const ends = fluencyRoundEnds();
    expect(fluencyClock(ends[0]).round).toBe(1);
    expect(fluencyClock(ends[2] + 5)).toEqual({ round: 3, left: 0 });
  });

  it("each instruction moves the drill forward", () => {
    expect(fluencyInstruction(0)).toMatch(/60 seconds/);
    expect(fluencyInstruction(1)).toMatch(/45 seconds/);
    expect(fluencyInstruction(2)).toMatch(/goodbye/);
  });
});

describe("drill prompts", () => {
  it("theme is stable for a day and exists in both languages", () => {
    expect(drillTheme("fluency", "en", "2026-12-06")).toBe(drillTheme("fluency", "en", "2026-12-06"));
    expect(drillTheme("retell", "ca", "2026-12-06")).toBeTruthy();
  });

  it("drill replaces the chat prompt, in the learner's language", () => {
    const en = liveSystemPrompt({ level: "B1", name: "Ana", topic: null, drill: { kind: "fluency", theme: "your last weekend" } });
    expect(en).toMatch(/4-3-2/);
    expect(en).toMatch(/your last weekend/);
    expect(en).not.toMatch(/Choose a friendly everyday topic/);
    const ca = liveSystemPrompt({ level: "A2", name: "", topic: null, lang: "ca", drill: { kind: "retell", theme: "x" } });
    expect(ca).toMatch(/Catalan/);
    expect(ca).toMatch(/retell/);
    expect(ca).toMatch(/Spanish/);
  });
});
