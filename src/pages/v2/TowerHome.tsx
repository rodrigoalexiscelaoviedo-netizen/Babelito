import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BookOpenText, Check, Flame, Gamepad2, Headphones, Layers, MessageCircle, Sparkles, Star, Target } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useTowerData, type DayBrick } from "../../lib/useTowerData";
import type { Level } from "../../lib/types";
import Tower from "../../components/v2/Tower";
import Maica, { type MaicaMood } from "../../components/Maica";
import Confetti from "../../components/Confetti";
import { maicaEmit } from "../../lib/maicaBus";
import { playSound } from "../../lib/gameSound";
import { completeLesson, getTodayLesson } from "../../lib/dailyLesson";
import { awardXp, DAILY_LESSON_XP, dailyLessonRefKey } from "../../lib/xp";
import { localDateISO } from "../../lib/dates";
import { consolidateLevel } from "../../lib/leveling";
import { dateLocale, tFor } from "../../i18n";

const ICONS: Record<DayBrick["id"], typeof Layers> = { review: Layers, listen: Headphones, mission: Target, talk: MessageCircle };
const DAY_KEY = "babelito:v2:day-done";

/**
 * Inicio de la versión nueva: la torre (tu nivel real) y los tres ladrillos del
 * día, con un solo botón para seguir. Al poner el tercero se cierra el día:
 * cuenta para la racha y da el XP de la práctica diaria.
 */
export default function TowerHome() {
  const { profile, refreshProfile } = useAuth();
  const t = tFor(profile?.learning_language);
  const navigate = useNavigate();
  const { data, loading } = useTowerData(profile);
  const [celebrate, setCelebrate] = useState(false);
  const closing = useRef(false);

  // Consolidación diaria del nivel, igual que en la versión actual.
  useEffect(() => {
    if (!profile?.diagnostic_complete || profile.level_updated_on === localDateISO()) return;
    consolidateLevel(profile)
      .then((r) => { if (r.changed) void refreshProfile(); })
      .catch((err) => console.warn("[leveling]", err));
  }, [profile?.id, profile?.diagnostic_complete, profile?.level_updated_on]);

  const bricks = data?.bricks ?? [];
  const doneCount = bricks.filter((b) => b.task.done).length;
  const allDone = bricks.length > 0 && doneCount === bricks.length;
  const next = bricks.find((b) => !b.task.done);

  // Cerrar el día una sola vez cuando están los tres ladrillos.
  useEffect(() => {
    if (!profile || !allDone || closing.current) return;
    const today = localDateISO();
    let seen = "";
    try { seen = localStorage.getItem(DAY_KEY) ?? ""; } catch { /* sin almacenamiento */ }
    if (seen === today) return;
    closing.current = true;
    const lang = profile.learning_language || "en";
    (async () => {
      try {
        await getTodayLesson(profile.id, lang);
        await completeLesson(profile.id, lang);
        await awardXp(profile.id, { source: "daily_lesson", refKey: dailyLessonRefKey(), amount: DAILY_LESSON_XP });
      } catch (e) {
        console.warn("[tower] cerrar el día", e);
      }
      try { localStorage.setItem(DAY_KEY, today); } catch { /* sin almacenamiento */ }
      setCelebrate(true);
      maicaEmit("celebrate");
    })();
  }, [allDone, profile]);

  const firstName = profile?.name?.split(" ")[0] ?? t("home.nameFallback");
  const streak = data?.streak ?? 0;
  // Duerme solo si no hubo práctica ni hoy ni ayer.
  const recent = (data?.plan?.days ?? []).slice(-2).some((d) => d.active);
  const mood: MaicaMood = allDone ? "celebrating" : !loading && !recent && (data?.xp ?? 0) > 0 ? "sleeping" : "happy";
  const level: Level = data?.level ?? "A1";
  const nextLevel = data?.ladder?.next ?? null;

  return (
    <div className="mx-auto max-w-xl">
      {celebrate && (
        <div
          className="overlay-fade fixed inset-0 z-50 flex items-center justify-center bg-ink-900/85 backdrop-blur-md"
          onClick={() => setCelebrate(false)}
          role="dialog"
          aria-label={t("v2.dayComplete")}
        >
          <div className="card relative mx-4 w-full max-w-xs animate-pop-in p-8 text-center">
            <Confetti pieces={34} spread={190} />
            <Maica mood="celebrating" size="lg" className="mx-auto" />
            <p className="mt-2 font-display text-2xl font-extrabold">{t("v2.dayComplete")}</p>
            <p className="mt-2 text-sm text-paper-muted">{t("v2.dayCompleteBody", { xp: DAILY_LESSON_XP })}</p>
            <p className="mt-4 text-xs text-paper-faint">{t("home.tapContinue")}</p>
          </div>
        </div>
      )}

      <header className="mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="eyebrow mb-1">
            {new Date().toLocaleDateString(dateLocale(profile?.learning_language), { weekday: "long", day: "numeric", month: "long" })}
          </p>
          <h1 className="page-title">{t("v2.hello", { name: firstName })}</h1>
          <div className="mt-3 flex flex-wrap gap-2">
            <span className={`stat-chip ${streak > 0 ? "text-coral" : "text-paper-muted"}`}>
              <Flame size={16} className={streak > 0 ? "flame-live text-gold" : ""} aria-hidden />
              {t("v2.streak", { n: streak })}
            </span>
            <span className="stat-chip text-paper-muted">
              <Star size={15} className="text-gold" aria-hidden />
              {t("v2.xp", { n: (data?.xp ?? 0).toLocaleString(dateLocale(profile?.learning_language)) })}
            </span>
          </div>
        </div>
        <Maica mood={mood} size="lg" facing="left" interactive listen className="-mr-2 shrink-0" label={t("maica.label")} />
      </header>

      {/* ── La torre ── */}
      <section aria-labelledby="floor-title" className="card mb-5 grid grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] items-center gap-4 p-5">
        <Tower level={level} percent={data?.floorPercent ?? 0} />
        <div className="min-w-0">
          <p className="text-xs font-semibold text-paper-muted">{t("v2.yourFloor")}</p>
          <h2 id="floor-title" className="font-display text-5xl font-extrabold leading-none text-coral">{level}</h2>
          {loading ? (
            <div className="skeleton mt-3 h-4 w-32" />
          ) : nextLevel ? (
            <>
              <p className="mt-3 text-sm font-semibold">{t("v2.toNext", { pct: data?.floorPercent ?? 0, next: nextLevel })}</p>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-ink-600" aria-hidden>
                <div className="h-full rounded-full bg-gold-soft transition-[width] duration-700 ease-out-expo" style={{ width: `${data?.floorPercent ?? 0}%` }} />
              </div>
              <p className="mt-2 text-xs text-paper-muted">{(data?.floorPercent ?? 0) === 0 ? t("v2.noEvidence") : t("v2.climbHint")}</p>
            </>
          ) : (
            <p className="mt-3 text-sm text-paper-muted">{t("v2.topFloor")}</p>
          )}
          <Link to="/progress" className="mt-3 inline-block text-xs font-semibold text-coral hover:underline">{t("v2.howToClimb")}</Link>
        </div>
      </section>

      {/* ── Los tres ladrillos de hoy ── */}
      <section aria-labelledby="today-title" className="mb-5">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 id="today-title" className="font-display text-xl font-extrabold">{t("v2.todayTitle")}</h2>
          <span className="text-sm font-semibold text-paper-muted tabular-nums">{doneCount}/{bricks.length || 3}</span>
        </div>

        {loading ? (
          <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-16 rounded-xl" />)}</div>
        ) : bricks.length === 0 ? (
          <div className="card p-5 text-center">
            <p className="mb-3 text-sm text-paper-muted">{t("v2.offline")}</p>
            <Link to="/review" className="btn-coral">{t("v2.offlineCta")}</Link>
          </div>
        ) : (
          <ol className="flex flex-col-reverse gap-2">
            {bricks.map((b) => {
              const Icon = ICONS[b.id];
              const isNext = next?.id === b.id;
              return (
                <li key={b.id}>
                  <Link
                    to={b.task.to}
                    onClick={() => playSound("tap")}
                    className={`flex items-center gap-3 rounded-xl p-3.5 transition-transform duration-150 active:scale-[0.98] ${
                      b.task.done
                        ? "brick-set bg-coral text-ink-900"
                        : isNext
                        ? "brick-current bg-ink-700 ring-2 ring-coral"
                        : "bg-ink-700 ring-1 ring-ink-600"
                    }`}
                  >
                    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${b.task.done ? "bg-ink-900/20" : "bg-coral/10 text-coral"}`}>
                      {b.task.done ? <Check size={20} aria-hidden /> : <Icon size={20} aria-hidden />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{b.task.title}</span>
                      <span className={`block truncate text-xs ${b.task.done ? "text-ink-900/80" : "text-paper-muted"}`}>
                        {b.task.done ? t("v2.brickDone") : t("v2.minutes", { n: b.task.minutes })}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {next && (
        <button
          type="button"
          onClick={() => {
            playSound("tap");
            navigate(next.task.to);
          }}
          className="btn-coral mb-6 w-full py-4 text-base"
        >
          {doneCount === 0 ? t("v2.start") : t("v2.continue")}
        </button>
      )}
      {allDone && !loading && (
        <div className="card mb-6 flex items-center gap-3 p-4">
          <Sparkles size={20} className="shrink-0 text-gold" aria-hidden />
          <p className="text-sm">{t("v2.allDoneHint")}</p>
        </div>
      )}

      <div className="mb-5 grid grid-cols-2 gap-3">
        <Link to="/situations" className="card card-interactive p-4">
          <Target size={22} className="mb-2 text-coral" aria-hidden />
          <span className="block font-display text-sm font-bold">{t("v2.seePath")}</span>
          <span className="block text-xs text-paper-muted">{t("v2.seePathBody")}</span>
        </Link>
        <Link to="/play" className="card card-interactive p-4">
          <Gamepad2 size={22} className="mb-2 text-coral" aria-hidden />
          <span className="block font-display text-sm font-bold">{t("v2.quickGame")}</span>
          <span className="block text-xs text-paper-muted">{t("v2.quickGameBody")}</span>
        </Link>
      </div>

      <Link to="/library" className="flex items-center justify-center gap-2 text-sm font-medium text-paper-muted hover:text-paper">
        <BookOpenText size={15} aria-hidden />
        {t("v2.library")}
      </Link>
    </div>
  );
}
