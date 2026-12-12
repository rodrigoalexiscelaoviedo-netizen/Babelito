import { describe, expect, it } from "vitest";
import { KITS } from "../components/v2/world/roomKits";
import { challengeOrder, OBJECT_WORDS, roomFinds, targetWord } from "../lib/roomObjects";

describe("roomObjects", () => {
  it("cada sala tiene al menos cinco objetos y ninguna palabra repetida", () => {
    for (const id of Object.keys(KITS)) {
      const finds = roomFinds(id);
      expect(finds.length).toBeGreaterThanOrEqual(5);
      const words = finds.map((f) => f.word.en);
      expect(new Set(words).size).toBe(words.length);
      expect(new Set(finds.map((f) => f.key)).size).toBe(finds.length);
    }
  });

  it("una sala desconocida usa el kit por defecto", () => {
    expect(roomFinds("nope").length).toBeGreaterThanOrEqual(5);
  });

  it("todas las palabras tienen los tres idiomas", () => {
    for (const w of Object.values(OBJECT_WORDS)) {
      expect(w.en && w.ca && w.es).toBeTruthy();
    }
  });

  it("elige la palabra del idioma que se aprende", () => {
    expect(targetWord(OBJECT_WORDS.Door, "ca")).toBe("porta");
    expect(targetWord(OBJECT_WORDS.Door, "en")).toBe("door");
    expect(targetWord(OBJECT_WORDS.Door, null)).toBe("door");
  });

  it("el desafío baraja sin perder ni repetir elementos y es estable", () => {
    const xs = [1, 2, 3, 4, 5, 6, 7];
    const a = challengeOrder(xs, 42);
    expect([...a].sort()).toEqual(xs);
    expect(challengeOrder(xs, 42)).toEqual(a);
    expect(xs).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });
});
