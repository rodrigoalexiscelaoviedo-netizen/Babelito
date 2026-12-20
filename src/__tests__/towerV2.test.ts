// @vitest-environment jsdom
import { describe, expect, it, beforeEach } from "vitest";
import { pickBricks, floorPercent } from "../lib/useTowerData";
import { currentUiVersion, setUiVersion } from "../lib/uiVersion";
import type { PlanTask } from "../lib/plan";
import type { Ladder } from "../lib/levelLadder";

const task = (id: string, done = false): PlanTask => ({ id, title: id, detail: "", to: `/${id}`, minutes: 5, done } as PlanTask);

describe("ladrillos del día", () => {
  it("charla y oído primero; de tercero, el repaso", () => {
    const b = pickBricks([task("talk"), task("listen"), task("review"), task("mission"), task("error")]);
    expect(b.map((x) => x.id)).toEqual(["talk", "listen", "review"]);
  });
  it("sin repaso pendiente, de tercero va la sala de la misión", () => {
    expect(pickBricks([task("talk"), task("listen"), task("mission")]).map((x) => x.id)).toEqual(["talk", "listen", "mission"]);
  });
});

describe("porcentaje del piso", () => {
  const g = (percent: number, met = percent >= 100, counts = true) => ({ percent, met, counts });
  const ladder = (goals: ReturnType<typeof g>[], next: string | null = "B2") => ({ next, goals } as unknown as Ladder);
  it("es el promedio de las metas que cuentan", () => {
    expect(floorPercent(ladder([g(100), g(50), g(0), g(100, true, false)]))).toBe(50);
  });
  it("no llega a 100 mientras falte una meta", () => {
    expect(floorPercent(ladder([g(100), g(100), g(99, false)]))).toBe(95);
    expect(floorPercent(ladder([g(100), g(100)]))).toBe(100);
  });
  it("sin datos es 0, y en la cima 100", () => {
    expect(floorPercent(ladder([g(0), g(0)]))).toBe(0);
    expect(floorPercent(ladder([], null))).toBe(100);
    expect(floorPercent(null)).toBe(0);
  });
});

describe("interruptor de versión", () => {
  beforeEach(() => localStorage.clear());
  it("arranca en la versión actual y se recuerda", () => {
    expect(currentUiVersion()).toBe("v1");
    setUiVersion("v2");
    expect(currentUiVersion()).toBe("v2");
    expect(document.documentElement.dataset.ui).toBe("v2");
    setUiVersion("v1");
    expect(currentUiVersion()).toBe("v1");
  });
});
