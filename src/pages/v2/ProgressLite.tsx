import { lazy, Suspense, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Flame, Star } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useTowerData } from "../../lib/useTowerData";
import Tower from "../../components/v2/Tower";
import { dateLocale, tFor } from "../../i18n";
import { canWebGL } from "../../components/v2/world/useWorldTheme";

const TowerScene = lazy(() => import("../../components/v2/world/TowerScene"));

/**
 * Progreso de la versión nueva: corto. La torre, la racha, la semana y lo que
 * hace falta para subir de piso. El detalle completo sigue a un toque.
 * Lo que no tiene datos todavía no se muestra (nada de anillos en cero).
 */
export default function ProgressLite() {
  const { profile } = useAuth();
  const t = tFor(profile?.learning_language);
  const { data, loading } = useTowerData(profile);
  const [webgl] = useState(canWebGL);
  const loc = dateLocale(profile?.learning_language);
  const ladder = data?.ladder;
  const days = data?.plan?.days ?? [];
  const goals = data?.plan?.goals ?? [];
  const steps = (ladder?.goals ?? []).filter((g) => g.counts || g.percent > 0);

  return (
    <div className="mx-auto max-w-xl">
      <p className="eyebrow mb-1">{t("v2.progressEyebrow")}</p>
      <h1 className="page-title mb-5">{t("v2.progressTitle")}</h1>

      {webgl ? (
        <section className="world-sky relative -mx-4 mb-4 overflow-hidden sm:mx-0 sm:rounded-3xl" aria-label={t("v2.yourFloor")}>
          <Suspense fallback={<div style={{ height: 340 }} />}>
            <TowerScene level={data?.level ?? "A1"} percent={data?.floorPercent ?? 0} bricks={[]} height={340} label={t("v2.towerLabel", { level: data?.level ?? "A1", pct: data?.floorPercent ?? 0 })} />
          </Suspense>
          <div className="pointer-events-none absolute left-4 top-3 rounded-2xl bg-ink-900/75 px-3 py-2 backdrop-blur-sm">
            <p className="text-xs font-semibold text-paper-muted">{t("v2.yourFloor")}</p>
            <p className="font-display text-3xl font-extrabold leading-none text-coral">{data?.level ?? "…"}</p>
          </div>
        </section>
      ) : null}
      {webgl && ladder?.message && <p className="-mt-1 mb-4 text-sm text-paper-muted">{ladder.message}</p>}
      {webgl ? null : (
        <section className="card mb-4 grid grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] items-center gap-4 p-5" aria-label={t("v2.yourFloor")}>
        <Tower level={data?.level ?? "A1"} percent={data?.floorPercent ?? 0} />
        <div className="min-w-0">
          <p className="text-xs font-semibold text-paper-muted">{t("v2.yourFloor")}</p>
          <p className="font-display text-5xl font-extrabold leading-none text-coral">{data?.level ?? "…"}</p>
          {ladder?.message && <p className="mt-3 text-sm text-paper-muted">{ladder.message}</p>}
        </div>
      </section>
      )}

      <div className="mb-4 grid grid-cols-2 gap-3">
        <div className="card p-4">
          <Flame size={20} className="mb-1 text-gold" aria-hidden />
          <p className="font-display text-3xl font-extrabold tabular-nums">{loading ? "…" : data?.streak ?? 0}</p>
          <p className="text-xs text-paper-muted">{t("v2.streakLabel")}</p>
        </div>
        <div className="card p-4">
          <Star size={20} className="mb-1 text-gold" aria-hidden />
          <p className="font-display text-3xl font-extrabold tabular-nums">{loading ? "…" : (data?.xp ?? 0).toLocaleString(loc)}</p>
          <p className="text-xs text-paper-muted">{t("v2.xpLabel")}</p>
        </div>
      </div>

      {days.length > 0 && (
        <section className="card mb-4 p-5" aria-labelledby="week-title">
          <h2 id="week-title" className="mb-3 font-display text-lg font-bold">{t("v2.thisWeek")}</h2>
          <ol className="mb-4 grid grid-cols-7 gap-1.5">
            {days.map((d) => (
              <li key={d.date} className="flex flex-col items-center gap-1">
                <span
                  className={`h-8 w-full rounded-md ${d.active ? "brick-set bg-coral" : "bg-ink-600"} ${d.isToday ? "ring-2 ring-gold" : ""}`}
                  aria-label={`${d.label}: ${d.active ? t("v2.practised") : t("v2.notPractised")}`}
                />
                <span className="text-[11px] text-paper-muted">{d.label}</span>
              </li>
            ))}
          </ol>
          <ul className="space-y-3">
            {goals.map((g) => (
              <li key={g.id}>
                <div className="mb-1 flex justify-between text-sm">
                  <span>{g.label}</span>
                  <span className="tabular-nums text-paper-muted">{Math.min(g.current, g.target)}/{g.target}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-ink-600" aria-hidden>
                  <div className={`h-full rounded-full ${g.current >= g.target ? "bg-mint" : "bg-coral"}`} style={{ width: `${Math.min(100, (g.current / g.target) * 100)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {ladder?.next && steps.length > 0 && (
        <section className="card mb-4 p-5" aria-labelledby="climb-title">
          <h2 id="climb-title" className="mb-3 font-display text-lg font-bold">{t("v2.toClimb", { next: ladder.next })}</h2>
          <ul className="space-y-3">
            {steps.map((g) => (
              <li key={g.id} className="flex items-start gap-3">
                <span className={`mt-0.5 h-5 w-5 shrink-0 rounded ${g.met ? "bg-mint" : "border-2 border-ink-500"}`} aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{g.label}</span>
                  <span className="block text-xs text-paper-muted">{g.value}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Link to="/progress?detail=1" className="card-interactive card flex items-center justify-between p-4 text-sm font-semibold">
        {t("v2.seeDetail")}
        <ChevronRight size={18} aria-hidden />
      </Link>
    </div>
  );
}
