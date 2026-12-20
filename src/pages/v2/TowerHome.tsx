import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BookOpenText, Check, Flame, Gamepad2, Headphones, Layers, MessageCircle, Sparkles, Star, Target } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useTowerData, type DayBrick } from "../../lib/useTowerData";
import type { Level } from "../../lib/types";
import Tower from "../../components/v2/Tower";
import Maica, { type MaicaMood } from "../../components/Maica";
import { canWebGL } from "../../components/v2/world/useWorldTheme";

const TowerScene = lazy(() => import("../../components/v2/world/TowerScene"));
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
  const [webgl] = useState(canWebGL);

  const bubble = allDone ? t("v2.sayDone") : doneCount === 0 ? t("v2.sayStart") : t("v2.sayPartial", { done: doneCount, next: next?.task.title ?? "" });
  const celebrateModal = celebrate && (
    <div className="overlay-fade fixed inset-0 z-50 flex items-center justify-center bg-ink-900/85 backdrop-blur-md" onClick={() => setCelebrate(false)} role="dialog" aria-label={t("v2.dayComplete")}>
      <div className="card relative mx-4 w-full max-w-xs animate-pop-in p-8 text-center">
        <Confetti pieces={34} spread={190} />
        <Maica mood="celebrating" size="lg" className="mx-auto" />
        <p className="mt-2 font-display text-2xl font-extrabold">{t("v2.dayComplete")}</p>
        <p className="mt-2 text-sm text-paper-muted">{t("v2.dayCompleteBody", { xp: DAILY_LESSON_XP })}</p>
        <p className="mt-4 text-xs text-paper-faint">{t("home.tapContinue")}</p>
      </div>
    </div>
  );

  // Con 3D, el inicio es la torre a pantalla completa y el día encima, como un HUD.
  if (webgl) {
    return (
      <div className="world-sky fixed inset-x-0 top-0 z-20 !h-[calc(100dvh-3.5rem-env(safe-area-inset-bottom))] overflow-hidden md:left-60 md:!h-dvh">
        {celebrateModal}
        <Suspense fallback={<div className="grid h-full place-items-center"><Tower level={level} percent={data?.floorPercent ?? 0} className="w-40" /></div>}>
          <TowerScene
            level={level}
            percent={data?.floorPercent ?? 0}
            bricks={bricks.map((b) => ({ key: b.id, done: b.task.done }))}
            mood={mood === "sleeping" ? "sleeping" : mood === "celebrating" ? "celebrating" : "happy"}
            height="100%"
            target={-0.2}
            label={t("v2.towerLabel", { level, pct: data?.floorPercent ?? 0 })}
            onBrickTap={(i) => {
              const b = bricks[i];
              if (b && !b.task.done) navigate(b.task.to);
            }}
            onMaicaTap={() => maicaEmit("love")}
          />
        </Suspense>

        <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-3 p-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <div className="hud-chip pointer-events-auto min-w-0 rounded-2xl px-3 py-1.5">
            <p className="truncate text-[11px] font-semibold text-paper-muted">
              {loading ? new Date().toLocaleDateString(dateLocale(profile?.learning_language), { weekday: "long", day: "numeric", month: "long" }) : t("v2.floorBuilt", { level, pct: data?.floorPercent ?? 0 })}
            </p>
            <h1 className="truncate font-display text-lg font-extrabold text-paper">{t("v2.hello", { name: firstName })}</h1>
          </div>
          <div className="pointer-events-auto flex shrink-0 gap-1.5">
            <span className={`hud-chip flex items-center gap-1 rounded-full px-3 py-2 text-sm font-bold ${streak > 0 ? "text-coral" : "text-paper-muted"}`} aria-label={t("v2.streak", { n: streak })}>
              <Flame size={16} className={streak > 0 ? "flame-live text-gold" : ""} aria-hidden />
              {streak}
            </span>
            <span className="hud-chip flex items-center gap-1 rounded-full px-3 py-2 text-sm font-bold text-paper-muted" aria-label={t("v2.xp", { n: data?.xp ?? 0 })}>
              <Star size={15} className="text-gold" aria-hidden />
              {(data?.xp ?? 0).toLocaleString(dateLocale(profile?.learning_language))}
            </span>
          </div>
        </header>

        <p className="hud-bubble pointer-events-none absolute left-3 top-[calc(4.6rem+env(safe-area-inset-top))] z-10 max-w-[62%] rounded-2xl rounded-tl-md px-3.5 py-2.5 text-sm font-semibold text-paper" aria-live="polite">
          {bubble}
        </p>
        {nextLevel && (
          <Link to="/progress" className="hud-chip absolute right-3 top-[calc(4.9rem+env(safe-area-inset-top))] z-10 rounded-full px-3 py-1.5 text-xs font-bold text-coral">
            {t("v2.howToClimb")}
          </Link>
        )}

        <section aria-labelledby="today-title" className="hud-panel absolute inset-x-0 bottom-0 z-10 mx-auto max-w-xl rounded-t-3xl p-4">
          <div className="mb-2 flex items-baseline justify-between">
            <h2 id="today-title" className="font-display text-base font-extrabold">{t("v2.todayTitle")}</h2>
            <span className="text-sm font-semibold tabular-nums text-paper-muted">{doneCount}/{bricks.length || 3}</span>
          </div>
          {loading ? (
            <div className="mb-3 grid grid-cols-3 gap-2">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-16 rounded-xl" />)}</div>
          ) : bricks.length === 0 ? (
            <div className="mb-3 text-center">
              <p className="mb-2 text-sm text-paper-muted">{t("v2.offline")}</p>
              <Link to="/review" className="btn-coral">{t("v2.offlineCta")}</Link>
            </div>
          ) : (
            <ol className="mb-3 grid grid-cols-3 gap-2">
              {bricks.map((b) => {
                const Icon = ICONS[b.id];
                const isNext = next?.id === b.id;
                return (
                  <li key={b.id}>
                    <Link
                      to={b.task.to}
                      onClick={() => playSound("tap")}
                      className={`flex h-full flex-col items-center gap-1 rounded-xl px-1.5 py-2.5 text-center transition-transform duration-150 active:scale-[0.97] ${
                        b.task.done ? "brick-set bg-coral text-ink-900" : isNext ? "brick-current bg-ink-700 ring-2 ring-coral" : "bg-ink-700 ring-1 ring-ink-600"
                      }`}
                    >
                      <span className={`grid h-8 w-8 place-items-center rounded-lg ${b.task.done ? "bg-ink-900/20" : "bg-coral/10 text-coral"}`}>
                        {b.task.done ? <Check size={18} aria-hidden /> : <Icon size={18} aria-hidden />}
                      </span>
                      <span className="line-clamp-2 text-[11px] font-semibold leading-tight">{b.task.title}</span>
                      <span className={`text-[10px] ${b.task.done ? "text-ink-900/80" : "text-paper-muted"}`}>{b.task.done ? t("v2.brickDone") : t("v2.minutes", { n: b.task.minutes })}</span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          )}
          {next ? (
            <button type="button" onClick={() => { playSound("tap"); navigate(next.task.to); }} className="btn-coral w-full py-3.5 text-base">
              {doneCount === 0 ? t("v2.start") : t("v2.continue")}
            </button>
          ) : allDone && !loading ? (
            <p className="flex items-center justify-center gap-2 text-sm text-paper-muted"><Sparkles size={16} className="text-gold" aria-hidden /> {t("v2.allDoneHint")}</p>
          ) : null}
          <div className="mt-3 flex items-center justify-around text-xs font-semibold text-paper-muted">
            <Link to="/situations" className="flex items-center gap-1.5 hover:text-paper"><Target size={14} className="text-coral" aria-hidden /> {t("v2.seePath")}</Link>
            <Link to="/play" className="flex items-center gap-1.5 hover:text-paper"><Gamepad2 size={14} className="text-coral" aria-hidden /> {t("v2.quickGame")}</Link>
            <Link to="/library" className="flex items-center gap-1.5 hover:text-paper"><BookOpenText size={14} className="text-coral" aria-hidden /> {t("v2.library")}</Link>
          </div>
        </section>
      </div>
    );
  }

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

      <header className="mb-1 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="eyebrow mb-1">
            {loading ? new Date().toLocaleDateString(dateLocale(profile?.learning_language), { weekday: "long", day: "numeric", month: "long" }) : t("v2.floorBuilt", { level, pct: data?.floorPercent ?? 0 })}
          </p>
          <h1 className="page-title">{t("v2.hello", { name: firstName })}</h1>
        </div>
        <div className="mt-1 flex shrink-0 gap-1.5">
          <span className={`stat-chip ${streak > 0 ? "text-coral" : "text-paper-muted"}`} aria-label={t("v2.streak", { n: streak })}>
            <Flame size={16} className={streak > 0 ? "flame-live text-gold" : ""} aria-hidden />
            {streak}
          </span>
          <span className="stat-chip text-paper-muted" aria-label={t("v2.xp", { n: data?.xp ?? 0 })}>
            <Star size={15} className="text-gold" aria-hidden />
            {(data?.xp ?? 0).toLocaleString(dateLocale(profile?.learning_language))}
          </span>
        </div>
      </header>

      {/* ── La torre en 3D ── */}
      <section aria-labelledby="floor-title" className="world-sky relative -mx-4 mb-4 overflow-hidden sm:mx-0 sm:rounded-3xl">
        <h2 id="floor-title" className="sr-only">{t("v2.yourFloor")}: {level}</h2>
        {webgl ? (
          <Suspense fallback={<div className="grid h-[380px] place-items-center"><Tower level={level} percent={data?.floorPercent ?? 0} className="w-40" /></div>}>
            <TowerScene
              level={level}
              percent={data?.floorPercent ?? 0}
              bricks={bricks.map((b) => ({ key: b.id, done: b.task.done }))}
              mood={mood === "sleeping" ? "sleeping" : mood === "celebrating" ? "celebrating" : "happy"}
              height={380}
              label={t("v2.towerLabel", { level, pct: data?.floorPercent ?? 0 })}
              onBrickTap={(i) => {
                const b = bricks[i];
                if (b && !b.task.done) navigate(b.task.to);
              }}
              onMaicaTap={() => maicaEmit("love")}
            />
          </Suspense>
        ) : (
          <div className="grid h-[320px] place-items-center"><Tower level={level} percent={data?.floorPercent ?? 0} className="w-44" /></div>
        )}
        <p className="pointer-events-none absolute left-4 top-4 max-w-[60%] rounded-2xl rounded-bl-md bg-ink-700 px-3.5 py-2.5 text-sm font-semibold shadow-lg">
          {allDone ? t("v2.sayDone") : doneCount === 0 ? t("v2.sayStart") : t("v2.sayPartial", { done: doneCount, next: next?.task.title ?? "" })}
        </p>
        {webgl && <p className="pointer-events-none absolute bottom-3 right-4 text-xs font-semibold text-paper-muted">{t("v2.dragHint")}</p>}
        {nextLevel && (
          <Link to="/progress" className="absolute bottom-3 left-4 rounded-full bg-ink-700/90 px-3 py-1.5 text-xs font-bold text-coral shadow">
            {t("v2.howToClimb")}
          </Link>
        )}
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
