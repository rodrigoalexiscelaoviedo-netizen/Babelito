import { describe, expect, it } from "vitest";
import { JOURNEYS, journeyProgress, roomId } from "../lib/journeys";
import { SITUATIONS } from "../lib/situationsData";
import { SITUATIONS_CA } from "../lib/situationsDataCa";

const full = { phrases: true, dialogue: true, quiz: 80, roleplay: true };

describe("recorridos por tema", () => {
  it("todas las salas existen en inglés y en catalán", () => {
    for (const j of JOURNEYS) for (const r of j.rooms) {
      expect(SITUATIONS.some((s) => s.id === r), r).toBe(true);
      expect(SITUATIONS_CA.some((s) => s.id === roomId(r, "ca")), r).toBe(true);
    }
  });
  it("no repite salas dentro de un recorrido", () => {
    for (const j of JOURNEYS) expect(new Set(j.rooms).size).toBe(j.rooms.length);
  });
  it("sin avance: empieza por la primera sala", () => {
    const p = journeyProgress(JOURNEYS[0], "en", {});
    expect(p).toMatchObject({ done: 0, nextIdx: 0, percent: 0 });
  });
  it("salta las salas terminadas y sigue por la primera pendiente", () => {
    const j = JOURNEYS[0];
    const p = journeyProgress(j, "en", { [j.rooms[0]]: { steps: full }, [j.rooms[1]]: { steps: { phrases: true } } });
    expect(p).toMatchObject({ done: 1, nextIdx: 1, percent: 25 });
  });
  it("completo: sin siguiente y 100 %", () => {
    const j = JOURNEYS[1];
    const prog = Object.fromEntries(j.rooms.map((r) => [roomId(r, "ca"), { steps: full }]));
    expect(journeyProgress(j, "ca", prog)).toMatchObject({ done: j.rooms.length, nextIdx: -1, percent: 100 });
  });
});
