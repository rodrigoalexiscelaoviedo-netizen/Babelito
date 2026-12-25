import { describe, expect, it } from "vitest";
import { KITS } from "../components/v2/world/roomKits";
import { ROOM_SPECS } from "../components/v2/world/roomSpecs";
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

  it("cada sala tiene su propio decorado", () => {
    expect(Object.keys(ROOM_SPECS).sort()).toEqual(Object.keys(KITS).sort());
  });

  it("desde donde miras, se puede tocar al menos la mitad de cada objeto", () => {
    const eye = [0.4, 1.3, 2.4];
    const blocked: string[] = [];
    for (const id of Object.keys(KITS)) {
      const finds = roomFinds(id);
      // Distancia a la que el rayo hacia `to` entra en la caja de `b` (1 = el centro del objeto buscado).
      const enter = (to: readonly number[], b: (typeof finds)[number]) => {
        let near = 0;
        let far = Infinity;
        for (let i = 0; i < 3; i++) {
          const dir = to[i] - eye[i];
          const a = (b.at[i] - b.size[i] / 2 - eye[i]) / dir;
          const c = (b.at[i] + b.size[i] / 2 - eye[i]) / dir;
          near = Math.max(near, Math.min(a, c));
          far = Math.min(far, Math.max(a, c));
        }
        return near <= far ? near : Infinity;
      };
      for (const f of finds) {
        // Una grilla de puntos repartidos por el objeto: ¿cuántos se pueden tocar?
        const steps = [-0.4, -0.2, 0, 0.2, 0.4];
        const points = steps.flatMap((h) => steps.map((v) => [f.at[0] + h * f.size[0], f.at[1] + v * f.size[1], f.at[2] + h * f.size[2]]));
        const free = points.filter((q) => finds.every((o) => o === f || enter(q, o) >= enter(q, f))).length / points.length;
        if (free < 0.5) blocked.push(`${id}: ${f.key} ${Math.round(free * 100)}%`);
      }
    }
    expect(blocked).toEqual([]);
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
