import { describe, expect, it } from "vitest";
import {
  combinedScore,
  conversationScore,
  decideLevel,
  listeningScore,
  reviewScore,
  THRESHOLDS,
} from "../lib/leveling";

describe("componentes de puntaje", () => {
  it("repaso: el ease inicial (2.5) es neutral, no la nota máxima", () => {
    expect(reviewScore(2.8)).toBeCloseTo(1);
    expect(reviewScore(2.5)).toBeCloseTo(0.5);
    expect(reviewScore(1.3)).toBeCloseTo(0);
    expect(reviewScore(null)).toBeNull();
  });

  it("conversación: 0 errores es 1.0, 6 por sesión es 0.0", () => {
    expect(conversationScore(0, 4)).toBeCloseTo(1);
    expect(conversationScore(24, 4)).toBeCloseTo(0);
    expect(conversationScore(5, 0)).toBeNull();
  });

  it("escucha: aciertos sobre el total de todas las rondas", () => {
    expect(listeningScore([{ correct: 2, total: 4 }, { correct: 4, total: 4 }])).toBeCloseTo(0.75);
    expect(listeningScore([])).toBeNull();
  });

  it("promedio ponderado renormaliza si falta un componente", () => {
    expect(combinedScore({ review: 1, conversation: 0, listening: null })).toBeCloseTo(0.15 / 0.65);
    expect(combinedScore({ review: null, conversation: null, listening: null })).toBeNull();
  });
});

describe("decideLevel", () => {
  const strong = { review: 1, conversation: 1, listening: 1 };
  const weak = { review: 0, conversation: 0, listening: 0 };
  const seen = { sessions7d: 5, listening14d: 5 };

  it("no mueve el nivel con pocas conversaciones", () => {
    const d = decideLevel({ current: "B1", diagnosed: "B1", sessions7d: 2, listening14d: 5, parts: strong });
    expect(d.changed).toBe(false);
    expect(d.level).toBe("B1");
  });

  it("no sube sin evidencia de escucha, aunque el resto sea perfecto", () => {
    const d = decideLevel({ current: "B1", diagnosed: "B1", sessions7d: 5, listening14d: 0, parts: { ...strong, listening: null } });
    expect(d.changed).toBe(false);
  });

  it("el repaso perfecto no alcanza para subir si se habla flojo", () => {
    const d = decideLevel({ current: "B1", diagnosed: "B1", ...seen, parts: { review: 1, conversation: 0.5, listening: 0.7 } });
    expect(d.changed).toBe(false);
  });

  it("sube un solo escalón con buen desempeño sostenido", () => {
    const d = decideLevel({ current: "B1", diagnosed: "B1", ...seen, parts: strong });
    expect(d.level).toBe("B2");
    expect(d.changed).toBe(true);
  });

  it("nunca sube más de un escalón por encima del último test", () => {
    const d = decideLevel({ current: "B1", diagnosed: "A2", ...seen, parts: strong });
    expect(d.level).toBe("B1");
    expect(d.changed).toBe(false);
  });

  it("baja un escalón, sin bajar de diagnóstico − 1", () => {
    const down = decideLevel({ current: "B2", diagnosed: "B2", ...seen, parts: weak });
    expect(down.level).toBe("B1");
    const floor = decideLevel({ current: "B1", diagnosed: "B2", ...seen, parts: weak });
    expect(floor.level).toBe("B1");
    expect(floor.changed).toBe(false);
  });

  it("zona intermedia no cambia nada", () => {
    const mid = (THRESHOLDS.up + THRESHOLDS.down) / 2;
    const d = decideLevel({ current: "B1", diagnosed: "B1", ...seen, parts: { review: mid, conversation: mid, listening: mid } });
    expect(d.changed).toBe(false);
  });

  it("no se sale de A1 ni de C1", () => {
    expect(decideLevel({ current: "A1", diagnosed: "A1", ...seen, parts: weak }).level).toBe("A1");
    expect(decideLevel({ current: "C1", diagnosed: "C1", ...seen, parts: strong }).level).toBe("C1");
  });
});
