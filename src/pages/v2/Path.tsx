import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, Star, Target } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { SITUATIONS } from "../../lib/situationsData";
import { SITUATIONS_CA } from "../../lib/situationsDataCa";
import { loadProgress, isComplete, stepsCount, type SituationProgress } from "../../lib/situations";
import { JOURNEYS, journeyProgress, roomId } from "../../lib/journeys";
import { SITUATION_ICONS } from "../../components/situationIcons";
import { tFor } from "../../i18n";
import { canWebGL } from "../../components/v2/world/useWorldTheme";
import type { PathRoom } from "../../components/v2/world/PathScene";

const PathScene = lazy(() => import("../../components/v2/world/PathScene"));

const FLOORS = ["A1", "A2", "B1", "B2"] as const;

/** Estrellas de una sala según los pasos hechos (4 pasos: 1, 2, 3 estrellas). */
export function roomStars(steps: number): number {
  return steps >= 4 ? 3 : steps >= 3 ? 2 : steps >= 1 ? 1 : 0;
}

/**
 * El camino de la torre: las situaciones agrupadas por piso. Tu piso va
 * primero y abierto; la sala recomendada está marcada. Cada sala junta frases,
 * diálogo, quiz y roleplay, y da hasta tres estrellas.
 */
export default function Path() {
  const { profile } = useAuth();
  const t = tFor(profile?.learning_language);
  const ALL = profile?.learning_language === "ca" ? SITUATIONS_CA : SITUATIONS;
  const [progress, setProgress] = useState<Record<string, SituationProgress>>({});
  const myFloor = (FLOORS as readonly string[]).includes(profile?.current_level ?? "") ? profile!.current_level! : profile?.current_level === "C1" ? "B2" : "A1";

  useEffect(() => {
    if (!profile) return;
    let alive = true;
    void loadProgress(profile.id).then((p) => alive && setProgress(p)).catch(() => null);
    return () => {
      alive = false;
    };
  }, [profile]);

  const order = useMemo(() => {
    const i = FLOORS.indexOf(myFloor as (typeof FLOORS)[number]);
    return [FLOORS[i], ...FLOORS.slice(0, i).reverse(), ...FLOORS.slice(i + 1)];
  }, [myFloor]);

  const [webgl] = useState(canWebGL);
  const [viewFloor, setViewFloor] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const sceneRooms = useMemo<PathRoom[]>(() => {
    const mineRooms = ALL.filter((s) => s.level === myFloor);
    const rec =
      mineRooms.find((s) => { const n = stepsCount(progress[s.id]?.steps); return n > 0 && n < 4; }) ??
      mineRooms.find((s) => stepsCount(progress[s.id]?.steps) === 0);
    return ALL.map((s) => ({ id: s.id, level: s.level, steps: stepsCount(progress[s.id]?.steps), recommended: rec?.id === s.id }));
  }, [ALL, progress, myFloor]);
  const floorShown = viewFloor ?? myFloor;
  const recId = sceneRooms.find((r) => r.recommended && r.level === floorShown)?.id ?? null;
  const pickedId = picked && ALL.some((s) => s.id === picked && s.level === floorShown) ? picked : recId;
  const pickedPack = ALL.find((s) => s.id === pickedId);
  const pickedSteps = pickedPack ? stepsCount(progress[pickedPack.id]?.steps) : 0;
  const PickedIcon = pickedPack ? SITUATION_ICONS[pickedPack.icon] ?? Target : Target;

  const totalStars = ALL.reduce((a, s) => a + roomStars(stepsCount(progress[s.id]?.steps)), 0);

  return (
    <div className="mx-auto max-w-xl">
      <p className="eyebrow mb-1">{t("v2.pathEyebrow")}</p>
      <h1 className="page-title mb-1">{t("v2.pathTitle")}</h1>
      <p className="mb-6 flex items-center gap-1.5 text-paper-muted">
        <Star size={16} className="fill-gold-soft text-gold" aria-hidden />
        {t("v2.pathStars", { n: totalStars, total: ALL.length * 3 })}
      </p>

      <section aria-label={t("v2.journeysTitle")} className="mb-5">
        <h2 className="eyebrow mb-2">{t("v2.journeysTitle")}</h2>
        <ul className="flex snap-x gap-3 overflow-x-auto pb-2 [scrollbar-width:none]">
          {JOURNEYS.map((j) => {
            const jp = journeyProgress(j, profile?.learning_language, progress);
            const Icon = SITUATION_ICONS[j.icon] ?? Target;
            const lang = profile?.learning_language === "ca" ? "ca" : "en";
            const nextRoom = jp.nextIdx >= 0 ? ALL.find((s) => s.id === roomId(j.rooms[jp.nextIdx], profile?.learning_language)) : undefined;
            const started = jp.done > 0 || (nextRoom && stepsCount(progress[nextRoom.id]?.steps) > 0);
            return (
              <li key={j.id} className="w-64 shrink-0 snap-start rounded-2xl bg-ink-700 p-4 ring-1 ring-ink-600">
                <span className={`mb-2 grid h-9 w-9 place-items-center rounded-lg ${jp.percent === 100 ? "bg-mint/15 text-mint" : "bg-coral/10 text-coral"}`} aria-hidden>
                  <Icon size={18} />
                </span>
                <p className="font-display font-bold leading-tight">{j.title[lang]}</p>
                <p className="mb-3 mt-1 text-xs text-paper-muted">{j.blurb[lang]}</p>
                <div className="mb-1 h-1.5 overflow-hidden rounded-full bg-ink-600" role="progressbar" aria-valuenow={jp.percent} aria-valuemin={0} aria-valuemax={100} aria-label={j.title[lang]}>
                  <div className="h-full rounded-full bg-mint transition-all" style={{ width: `${jp.percent}%` }} />
                </div>
                <p className="mb-3 text-xs text-paper-faint">{t("v2.journeyProgress", { done: jp.done, total: jp.total })}</p>
                {nextRoom ? (
                  <Link to={`/situations/${nextRoom.id}`} className="btn-coral block px-3 py-2 text-center text-sm">
                    {t(started ? "v2.journeyContinue" : "v2.journeyStart", { room: nextRoom.title })}
                  </Link>
                ) : (
                  <p className="text-center text-sm font-semibold text-mint">{t("v2.journeyDone")}</p>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {webgl && (
        <section className="world-sky relative -mx-4 mb-5 overflow-hidden sm:mx-0 sm:rounded-3xl">
          <div className="absolute inset-x-4 top-3 z-10 flex gap-2" role="tablist" aria-label={t("v2.pathFloorsLabel")}>
            {FLOORS.map((f) => (
              <button
                key={f}
                type="button"
                role="tab"
                aria-selected={floorShown === f}
                onClick={() => {
                  setViewFloor(f);
                  setPicked(null);
                }}
                className={`rounded-full px-3.5 py-1.5 font-display text-sm font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-coral ${
                  floorShown === f ? "bg-coral text-ink-900 shadow-[2px_2px_0_rgb(var(--coral-deep))]" : "bg-ink-900/70 text-paper backdrop-blur-sm hover:bg-ink-800"
                }`}
              >
                {f}
                {f === myFloor ? " ★" : ""}
              </button>
            ))}
          </div>
          <Suspense fallback={<div style={{ height: 380 }} />}>
            <PathScene floors={FLOORS} myFloor={myFloor} floor={floorShown} rooms={sceneRooms} selected={pickedId} onSelect={setPicked} height={380} label={t("v2.pathSceneLabel")} />
          </Suspense>
          {pickedPack ? (
            <div className="absolute inset-x-3 bottom-3 flex items-center gap-3 rounded-2xl bg-ink-800/95 p-3 shadow-lg ring-1 ring-ink-600 backdrop-blur-sm">
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${pickedSteps >= 4 ? "bg-mint/15 text-mint" : "bg-coral/10 text-coral"}`} aria-hidden>
                <PickedIcon size={20} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{pickedPack.title}</span>
                <span className="block text-xs text-paper-muted">{t("v2.roomSteps", { n: pickedSteps })}</span>
              </span>
              <Link to={`/situations/${pickedPack.id}`} className="btn-coral shrink-0 px-4 py-2 text-sm">
                {t("v2.pathEnter")}
              </Link>
            </div>
          ) : (
            <p className="pointer-events-none absolute bottom-3 left-4 rounded-full bg-ink-900/70 px-3 py-1 text-xs font-semibold text-paper-muted backdrop-blur-sm">{t("v2.pathSceneHint")}</p>
          )}
        </section>
      )}

      {order.map((floor) => {
        const rooms = ALL.filter((s) => s.level === floor);
        if (rooms.length === 0) return null;
        const done = rooms.filter((s) => isComplete(progress[s.id]?.steps)).length;
        // Recomendada: la que está a medias o la primera sin empezar.
        const rec =
          rooms.find((s) => { const n = stepsCount(progress[s.id]?.steps); return n > 0 && n < 4; }) ??
          rooms.find((s) => stepsCount(progress[s.id]?.steps) === 0);
        const mine = floor === myFloor;
        return (
          <details key={floor} open={mine} className="group mb-4 rounded-2xl bg-ink-700 ring-1 ring-ink-600">
            <summary className="flex cursor-pointer list-none items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
              <span className={`grid h-12 w-14 shrink-0 place-items-center rounded-lg font-display text-lg font-extrabold ${mine ? "bg-coral text-ink-900 shadow-[3px_3px_0_rgb(var(--coral-deep))]" : "bg-ink-600"}`}>
                {floor}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display font-bold">{mine ? t("v2.floorMine") : t("v2.floorName", { level: floor })}</span>
                <span className="block text-xs text-paper-muted">{t("v2.floorRooms", { done, total: rooms.length })}</span>
              </span>
              <ChevronDown size={18} className="shrink-0 text-paper-muted transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <ol className="relative space-y-2 px-4 pb-4 pl-9 before:absolute before:bottom-6 before:left-[1.35rem] before:top-0 before:w-0.5 before:bg-ink-500">
              {rooms.map((s) => {
                const Icon = SITUATION_ICONS[s.icon] ?? Target;
                const n = stepsCount(progress[s.id]?.steps);
                const stars = roomStars(n);
                const isRec = mine && rec?.id === s.id;
                return (
                  <li key={s.id} className="relative">
                    <span
                      aria-hidden
                      className={`absolute -left-[1.15rem] top-1/2 h-3 w-3 -translate-y-1/2 rounded-full ring-4 ring-ink-700 ${n >= 4 ? "bg-mint" : n > 0 || isRec ? "bg-coral" : "bg-ink-500"}`}
                    />
                    <Link
                      to={`/situations/${s.id}`}
                      className={`flex items-center gap-3 rounded-xl p-3 transition-colors ${isRec ? "bg-coral/10 ring-2 ring-coral" : "hover:bg-ink-600"}`}
                    >
                      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${n >= 4 ? "bg-mint/15 text-mint" : "bg-coral/10 text-coral"}`}>
                        <Icon size={20} aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{s.title}</span>
                        <span className="block text-xs text-paper-muted">{isRec ? (n > 0 ? t("v2.roomContinue") : t("v2.roomNext")) : t("v2.roomSteps", { n })}</span>
                      </span>
                      <span className="flex shrink-0" aria-label={t("games.stars", { n: stars })}>
                        {[1, 2, 3].map((k) => (
                          <Star key={k} size={14} aria-hidden className={k <= stars ? "fill-gold-soft text-gold" : "text-ink-500"} />
                        ))}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </details>
        );
      })}
    </div>
  );
}
