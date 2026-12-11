import { describe, expect, it } from "vitest";
import { SITUATIONS } from "../lib/situationsData";
import { DETECTIVE } from "../lib/detectiveData";
import { builderRounds, comboMultiplier, gameXp, pairRounds, situationsUpTo, speedRounds, starsFor, tokenize } from "../lib/games";
import { roomStars } from "../pages/v2/Path";

const seq = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

describe("juegos", () => {
  it("situationsUpTo no incluye pisos de arriba", () => {
    const a2 = situationsUpTo(SITUATIONS, "A2");
    expect(a2.length).toBeGreaterThan(0);
    expect(a2.every((s) => s.level === "A1" || s.level === "A2")).toBe(true);
  });

  it("los ladrillos nunca vienen ya ordenados y tienen las mismas palabras", () => {
    for (const r of builderRounds(SITUATIONS, 12, seq(7))) {
      expect(r.bricks.join(" ")).not.toBe(r.answer.join(" "));
      expect([...r.bricks].sort()).toEqual([...r.answer].sort());
      expect(r.answer.length).toBeGreaterThanOrEqual(4);
    }
  });

  it("60 segundos: tres opciones distintas con la correcta adentro", () => {
    for (const r of speedRounds(SITUATIONS, 20, seq(3))) {
      expect(r.options).toHaveLength(3);
      expect(new Set(r.options).size).toBe(3);
      expect(r.correct).toBeGreaterThanOrEqual(0);
      // Las opciones son del mismo tipo que la consigna (palabra o frase).
      const isPhrase = (x: string) => x.trim().split(/\s+/).length > 3;
      const words = SITUATIONS.flatMap((s) => s.words).map((w) => w.en.toLowerCase());
      if (words.includes(r.prompt.toLowerCase())) expect(r.options.every((o) => !isPhrase(o) || o.split(" ").length < 6)).toBe(true);
    }
  });

  it("pares mínimos dicen a o b", () => {
    const r = pairRounds(10, seq(5));
    expect(r).toHaveLength(10);
    for (const x of r) expect(["a", "b"]).toContain(x.said);
  });

  it("cada frase del detective señala una palabra que existe", () => {
    for (const d of DETECTIVE) {
      expect(d.wrong).toBeLessThan(tokenize(d.text).length);
      expect(d.tip.length).toBeGreaterThan(10);
    }
  });

  it("estrellas, combo, XP y estrellas por sala", () => {
    expect([starsFor(100), starsFor(75), starsFor(50), starsFor(10)]).toEqual([3, 2, 1, 0]);
    expect([comboMultiplier(0), comboMultiplier(3), comboMultiplier(6)]).toEqual([1, 2, 3]);
    expect(gameXp(0)).toBe(5);
    expect(gameXp(50)).toBe(30);
    expect([roomStars(0), roomStars(1), roomStars(3), roomStars(4)]).toEqual([0, 1, 2, 3]);
  });
});
