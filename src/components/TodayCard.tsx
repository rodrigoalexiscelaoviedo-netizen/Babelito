import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  AudioLines,
  Blocks,
  Check,
  Clock,
  Ear,
  Flame,
  Headphones,
  Keyboard,
  Layers,
  MessageCircle,
  Mic,
  PenLine,
  Phone,
  Play,
  Sparkles,
  Target,
  Volume2,
  type LucideIcon,
} from "lucide-react";
import { isTriadComplete, type DailyLesson } from "../lib/dailyLesson";
import type { PlanTask } from "../lib/plan";
import type { WordDefinition } from "../lib/dictionary";
import { BrandDots } from "./Loader";
import { tFor } from "../i18n";

export interface TodayCardProps {
  lang: string;
  lesson: DailyLesson | null;
  /** Tareas recomendadas del plan. La conversación ya está en la práctica del día. */
  tasks: PlanTask[];
  loading: boolean;
  error: string;
  itemError: string;
  completing: boolean;
  streak: number;
  freezesLeft: number;
  wordDef: WordDefinition | null;
  onRetry: () => void;
  onComplete: () => void;
  onSpeak: (text: string) => void;
  /** Lo que va entre el camino del día y los extras (avisos de Inicio). */
  between?: ReactNode;
}

type StepKey = "session" | "call";
type Step = { key: StepKey; label: string; minutes: number; icon: LucideIcon; done: boolean; to: string };

/** La sesión de voz cuenta cuando están la frase y (si hay) la palabra. */
export function sessionDone(lesson: DailyLesson): boolean {
  return lesson.chunk_done && (!lesson.word || lesson.word_done);
}

/**
 * El día en tres capas, de arriba abajo:
 *  1. "Lo próximo": UNA sola cosa, grande, con su botón.
 *  2. La torre del día: sesión de voz (5 min) y llamada con el coach (2 min).
 *     Las dos se tildan solas al hacerlas: no hay nada que marcar a mano.
 *  3. Si queda tiempo: extras del plan (se tildan solos).
 */
export default function TodayCard(p: TodayCardProps) {
  const { lang, lesson, tasks, loading, error } = p;
  const t = tFor(lang);

  if (loading) {
    return (
      <div className="mb-8 space-y-4" aria-busy="true" aria-label="Loading today's practice">
        <div className="skeleton h-52 rounded-[1.75rem]" />
        <div className="skeleton h-24 rounded-xl2" />
      </div>
    );
  }

  if (error || !lesson) {
    return (
      <div className="card mb-8 p-6 text-center">
        <p className="mb-1 text-sm text-coral">{t("home.errLoad")}</p>
        {error && <p className="mb-3 text-xs text-paper-faint">{error}</p>}
        <button className="btn-coral px-4 py-2 text-sm" onClick={p.onRetry}>
          {t("home.tryAgain")}
        </button>
      </div>
    );
  }

  const steps: Step[] = [
    { key: "session", label: t("home.stepSession"), minutes: 5, icon: AudioLines, done: sessionDone(lesson), to: "/today" },
    { key: "call", label: t("home.stepCall"), minutes: 2, icon: Phone, done: lesson.convo_done, to: "/live" },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  const allChecked = isTriadComplete(lesson);
  const next = steps.find((s) => !s.done) ?? null;

  const extras = tasks.filter((x) => x.id !== "talk");
  const extraMinutes = extras.filter((x) => !x.done).reduce((a, x) => a + x.minutes, 0);

  return (
    <div className="mb-8 space-y-8">
      <Hero {...p} next={next} allChecked={allChecked} />

      {/* ── La torre del día ──────────────────────────────────────────── */}
      {!lesson.completed && (
        <section aria-labelledby="path-title">
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <h2 id="path-title" className="font-display text-xl font-extrabold tracking-tight">
              {t("home.coreTitle")}
            </h2>
            <p className="text-sm tabular-nums text-paper-muted">{t("home.coreCount", { done: doneCount, total: steps.length })}</p>
          </div>
          {/* El primer paso es la base y cada uno suma un ladrillo arriba. */}
          <ol className="flex flex-col-reverse items-center gap-2" aria-label={t("home.coreTitle")}>
            {steps.map((s, i) => (
              <PathNode key={s.key} step={s} index={i} current={next?.key === s.key} topic={lesson.topic} t={t} />
            ))}
          </ol>
          {p.itemError && (
            <p className="mt-3 text-center text-xs text-coral" role="alert">
              {p.itemError}
            </p>
          )}
        </section>
      )}

      {p.between}

      {/* ── Si queda tiempo ───────────────────────────────────────────── */}
      {extras.length > 0 && (
        <section aria-labelledby="extras-title">
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h2 id="extras-title" className="font-display text-xl font-extrabold tracking-tight">
              {t("home.extrasTitle")}
            </h2>
            {extraMinutes > 0 && <p className="text-sm text-paper-muted">{t("home.extrasMinutes", { n: extraMinutes })}</p>}
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {extras.map((task) => {
              const look = EXTRA_LOOK[task.id] ?? EXTRA_LOOK.default;
              return (
                <li key={task.id}>
                  <Link
                    to={task.to}
                    className="card card-lift press group flex h-full items-center gap-4 p-4"
                  >
                    <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${task.done ? "bg-mint text-ink-900" : look.tile}`}>
                      {task.done ? <Check size={22} aria-hidden /> : <look.icon size={22} aria-hidden />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block font-semibold leading-snug ${task.done ? "text-paper-muted line-through" : ""}`}>{task.title}</span>
                      <span className="mt-0.5 block text-xs text-paper-muted">{task.detail}</span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1 text-[11px] text-paper-faint">
                      <span className="flex items-center gap-1">
                        <Clock size={11} aria-hidden /> {t("planui.minutes", { n: task.minutes })}
                      </span>
                      <ArrowRight size={16} className="transition-transform duration-300 ease-out-expo group-hover:translate-x-1" aria-hidden />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

/** Color e icono de cada extra del plan (el color de la puerta a la que lleva). */
const EXTRA_LOOK: Record<string, { icon: LucideIcon; tile: string }> = {
  review: { icon: Layers, tile: "bg-mint/15 text-mint" },
  listen: { icon: Headphones, tile: "bg-sky/15 text-sky" },
  mission: { icon: Target, tile: "bg-coral/15 text-coral" },
  error: { icon: PenLine, tile: "bg-gold/20 text-gold" },
  default: { icon: Sparkles, tile: "bg-coral/15 text-coral" },
};

/* ─────────────────────────────────────────────────────────────────────────── */

function Hero(p: TodayCardProps & { next: Step | null; allChecked: boolean }) {
  const { lesson, lang } = p;
  const t = tFor(lang);
  if (!lesson) return null;

  // Día cerrado: el héroe festeja y deja la racha a la vista.
  if (lesson.completed) {
    return (
      <section className="hero-block hero-mint" aria-labelledby="hero-title">
        <HeroShapes icon={Check} />
        <p className="hero-eyebrow">{t("planui.todayTitle")}</p>
        <div className="relative flex items-center gap-4">
          <span className="grid h-16 w-16 shrink-0 animate-check-pop place-items-center rounded-full bg-ink-900/90 text-mint">
            <Check size={34} strokeWidth={3} aria-hidden />
          </span>
          <div>
            <h2 id="hero-title" className="hero-title">
              {t("home.allDone")}
            </h2>
            <p className="mt-1 text-sm font-medium opacity-80">{t("home.comeBack")}</p>
          </div>
        </div>
        {p.streak > 0 && (
          <p className="relative mt-5 inline-flex items-center gap-2 rounded-full bg-ink-900/90 px-4 py-2 font-display font-bold text-paper">
            <Flame size={18} className="flame-live text-gold" aria-hidden />
            {p.streak} {p.streak === 1 ? t("home.streakDay") : t("home.streakDays")}
          </p>
        )}
      </section>
    );
  }

  // Todo tildado: lo próximo es cerrar el día.
  if (p.allChecked || !p.next) {
    return (
      <section className="hero-block hero-gold" aria-labelledby="hero-title">
        <HeroShapes icon={Flame} />
        <p className="hero-eyebrow">{t("home.upNext")}</p>
        <h2 id="hero-title" className="hero-title">
          {t("home.closeTitle")}
        </h2>
        <p className="relative mt-2 max-w-sm text-sm font-medium opacity-80">{t("home.closeSub")}</p>
        <button className="hero-cta mt-6" disabled={p.completing} onClick={p.onComplete}>
          {p.completing ? (
            <>
              <BrandDots /> {t("home.saving")}
            </>
          ) : (
            <>
              {t("home.completeBtn")} <Flame size={18} aria-hidden />
            </>
          )}
        </button>
      </section>
    );
  }

  if (p.next.key === "session") {
    const phrase = lesson.chunk?.english;
    const what: Array<[LucideIcon, string]> = [
      [Ear, t("home.doListen")],
      [Blocks, t("home.doBuild")],
      [Mic, t("home.doSay")],
      [MessageCircle, t("home.doUse")],
    ];
    return (
      <section className="hero-block hero-sky" aria-labelledby="hero-title">
        <HeroShapes icon={AudioLines} />
        <p className="hero-eyebrow">
          {t("home.upNext")} · {t("home.sessionEyebrow")}
        </p>
        <h2 id="hero-title" className="hero-title">
          {phrase ? `“${phrase}”` : lesson.chunk_id ? t("home.chunkLoading") : t("home.phraseToday")}
        </h2>
        {lesson.chunk?.spanish && <p className="relative mt-1 text-sm italic opacity-80">{lesson.chunk.spanish}</p>}
        {/* Qué se va a hacer, en cuatro pasos: así se entiende antes de tocar. */}
        <ol className="relative mt-4 flex flex-wrap gap-2" aria-label={t("home.sessionWhat")}>
          {what.map(([Icon, label], i) => (
            <li key={label} className="inline-flex items-center gap-1.5 rounded-full bg-ink-900/15 px-3 py-1.5 text-sm font-semibold">
              <span className="sr-only">{i + 1}. </span>
              <Icon size={15} aria-hidden /> {label}
            </li>
          ))}
        </ol>
        <p className="relative mt-3 text-sm font-medium opacity-80">{t("home.sessionSub")}</p>
        <div className="relative mt-6 flex flex-wrap gap-3">
          <Link to="/today" className="hero-cta">
            <Play size={18} fill="currentColor" aria-hidden /> {t("home.startSession")}
          </Link>
          {phrase && (
            <button className="hero-cta-ghost" onClick={() => p.onSpeak(phrase)}>
              <Volume2 size={18} aria-hidden /> {t("home.listen")}
            </button>
          )}
        </div>
      </section>
    );
  }

  // La llamada con el coach: voz, sin escribir. El chat queda como alternativa.
  return (
    <section className="hero-block hero-coral" aria-labelledby="hero-title">
      <HeroShapes icon={Phone} />
      <p className="hero-eyebrow">
        {t("home.upNext")} · {t("home.callEyebrow")}
      </p>
      <h2 id="hero-title" className="hero-title">
        {t("home.callTitle")}
      </h2>
      <p className="relative mt-2 max-w-sm text-sm font-medium opacity-85">
        {lesson.topic ? t("home.callSub", { topic: lesson.topic }) : t("home.callSubFree")}
      </p>
      <div className="relative mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
        <Link to="/live" state={{ topic: lesson.topic }} className="hero-cta">
          <Phone size={18} aria-hidden /> {t("home.startCall")}
        </Link>
        <Link to="/conversation" state={{ topic: lesson.topic }} className="inline-flex items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline">
          <Keyboard size={16} aria-hidden /> {t("home.preferType")}
        </Link>
      </div>
    </section>
  );
}

/** Formas grandes de fondo: le dan carácter al bloque sin tapar el texto. */
function HeroShapes({ icon: Icon }: { icon?: LucideIcon }) {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
      {/* Ilustración grande del paso, recortada en la esquina */}
      {Icon && <Icon size={190} strokeWidth={1.25} className="hero-glyph absolute -bottom-10 -right-8 opacity-[0.16]" />}
    </span>
  );
}

/** Color de cada ladrillo cuando está puesto (texto que contrasta en los dos temas). */
const BRICK_DONE = ["bg-sky text-ink-900", "bg-coral text-ink-900"];
const BRICK_WIDTH = ["w-full", "w-[80%]"];

function PathNode({
  step,
  index,
  current,
  topic,
  t,
}: {
  step: Step;
  index: number;
  current: boolean;
  topic: string;
  t: ReturnType<typeof tFor>;
}) {
  const Icon = step.icon;
  return (
    <li className={BRICK_WIDTH[index % BRICK_WIDTH.length]}>
      <Link
        to={step.to}
        state={step.key === "call" ? { topic } : undefined}
        className={`brick relative flex h-14 w-full items-center gap-3 rounded-2xl px-4 text-left transition-[background-color,border-color,color,transform,box-shadow] duration-300 ease-spring active:translate-y-[3px] ${
          step.done
            ? `brick-set ${BRICK_DONE[index % BRICK_DONE.length]}`
            : current
            ? "brick-current border-2 border-coral bg-ink-700 text-paper"
            : "border-2 border-dashed border-ink-500 text-paper-muted"
        }`}
      >
        <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl ${step.done ? "bg-ink-900/20" : current ? "bg-coral/15 text-coral" : ""}`}>
          {step.done ? <Check size={18} strokeWidth={3} className="animate-check-pop" aria-hidden /> : <Icon size={18} aria-hidden />}
        </span>
        <span className="min-w-0 flex-1 font-semibold">
          {step.label}
          {step.done && <span className="sr-only"> ({t("home.doneSr")})</span>}
        </span>
        {current && !step.done ? (
          <span className="rounded-full bg-coral px-2.5 py-0.5 text-xs font-bold text-ink-900">{t("home.now")}</span>
        ) : (
          !step.done && <span className="text-xs tabular-nums opacity-80">{t("home.stepMinutes", { n: step.minutes })}</span>
        )}
      </Link>
    </li>
  );
}
