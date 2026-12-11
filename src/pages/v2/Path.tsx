import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, Star, Target } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { SITUATIONS } from "../../lib/situationsData";
import { SITUATIONS_CA } from "../../lib/situationsDataCa";
import { loadProgress, isComplete, stepsCount, type SituationProgress } from "../../lib/situations";
import { SITUATION_ICONS } from "../../components/situationIcons";
import { tFor } from "../../i18n";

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

  const totalStars = ALL.reduce((a, s) => a + roomStars(stepsCount(progress[s.id]?.steps)), 0);

  return (
    <div className="mx-auto max-w-xl">
      <p className="eyebrow mb-1">{t("v2.pathEyebrow")}</p>
      <h1 className="page-title mb-1">{t("v2.pathTitle")}</h1>
      <p className="mb-6 flex items-center gap-1.5 text-paper-muted">
        <Star size={16} className="fill-gold-soft text-gold" aria-hidden />
        {t("v2.pathStars", { n: totalStars, total: ALL.length * 3 })}
      </p>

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
