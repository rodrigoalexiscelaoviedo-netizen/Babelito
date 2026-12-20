import { useCallback, useEffect, useState } from "react";
import type { Profile, Level } from "./types";
import { LEVELS } from "./leveling";
import { buildPlan, loadPlanInput, type Plan, type PlanTask } from "./plan";
import { buildLadder, loadLadderEvidence, type Ladder } from "./levelLadder";
import { getStreakInfo } from "./dailyLesson";
import { getTotalXp } from "./xp";

/** Los tres ladrillos del día: repasar (o escuchar), una sala del camino y hablar. */
export interface DayBrick {
  id: "review" | "listen" | "mission" | "talk";
  task: PlanTask;
}

export interface TowerData {
  level: Level;
  /** 0–100: cuánto falta del piso actual (evidencia para subir). */
  floorPercent: number;
  ladder: Ladder | null;
  plan: Plan | null;
  bricks: DayBrick[];
  streak: number;
  freezesLeft: number;
  xp: number;
}

/**
 * Los tres ladrillos del día. El foco de Babelito es hablar y escuchar: charla primero,
 * oído después, y de tercero el repaso si hay pendientes (si no, la sala de la misión).
 */
export function pickBricks(tasks: PlanTask[]): DayBrick[] {
  const by = (id: string) => tasks.find((t) => t.id === id);
  const out: DayBrick[] = [];
  const talk = by("talk");
  if (talk) out.push({ id: "talk", task: talk });
  const listen = by("listen");
  if (listen) out.push({ id: "listen", task: listen });
  const third = by("review") ?? by("mission");
  if (third) out.push({ id: third.id as DayBrick["id"], task: third });
  return out;
}

/**
 * Porcentaje del piso: el promedio de las metas que cuentan para subir (las
 * mismas que se ven en Progreso), así el número y la lista nunca se contradicen.
 * Mientras falte alguna, no pasa de 95 %.
 */
export function floorPercent(ladder: Ladder | null): number {
  if (!ladder) return 0;
  if (!ladder.next) return 100;
  const counted = (ladder.goals ?? []).filter((g) => g.counts);
  if (counted.length === 0) return 0;
  const avg = Math.round(counted.reduce((a, g) => a + Math.max(0, Math.min(100, g.percent)), 0) / counted.length);
  return counted.some((g) => !g.met) ? Math.min(avg, 95) : avg;
}

/**
 * Datos de la versión nueva (Inicio y Progreso). Cada pieza falla por separado:
 * si una consulta no responde, el resto se muestra igual. Nunca se muestra un
 * error técnico.
 */
export function useTowerData(profile: Profile | null) {
  const [data, setData] = useState<TowerData | null>(null);
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);

  const level: Level = (LEVELS as string[]).includes(profile?.current_level ?? "") ? (profile!.current_level as Level) : "A1";

  useEffect(() => {
    if (!profile) return;
    let alive = true;
    (async () => {
      const lang = profile.learning_language === "ca" ? "ca" : "en";
      const [plan, ladder, streak, xp] = await Promise.all([
        loadPlanInput(profile).then(buildPlan).catch((e) => (console.warn("[tower] plan", e), null)),
        loadLadderEvidence(profile.id, profile.diagnosed_level)
          .then((ev) => buildLadder(level, ev, lang))
          .catch((e) => (console.warn("[tower] ladder", e), null)),
        getStreakInfo(profile.id, false).catch(() => ({ streak: 0, freezesLeft: 0 })),
        getTotalXp(profile.id).catch(() => 0),
      ]);
      if (!alive) return;
      setData({
        level,
        floorPercent: floorPercent(ladder),
        ladder,
        plan,
        bricks: plan ? pickBricks(plan.tasks) : [],
        streak: streak.streak,
        freezesLeft: streak.freezesLeft,
        xp,
      });
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [profile, level, reload]);

  const refresh = useCallback(() => setReload((r) => r + 1), []);
  return { data, loading, refresh, setData };
}
