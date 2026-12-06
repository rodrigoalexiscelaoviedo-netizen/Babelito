import { useEffect, useMemo, useRef, useState } from "react";
import { AudioLines, Blocks, Loader2, Mic, RotateCcw } from "lucide-react";
import type { GrammarLesson } from "../lib/grammarLessons";
import type { VoicePrefs } from "../lib/useVoicePrefs";
import { buildItems, fallbackOral, prepareOral, type OralItem } from "../lib/grammarVoice";
import { stopSpeech } from "../lib/speech";
import BuildDrill from "./drills/BuildDrill";
import OralDrill from "./drills/OralDrill";
import FeedbackSheet from "./drills/FeedbackSheet";
import type { DrillFeedback, Translator } from "./drills/parts";
import Maica from "./Maica";

type Step = { kind: "build"; i: number } | { kind: "oral"; i: number };

/**
 * Práctica de la lección sin teclado: dos frases para armar con fichas y tres
 * drills orales (la IA los prepara mientras se arman las frases).
 */
export default function GrammarVoicePractice({
  lesson,
  lang,
  level,
  variant,
  prefs,
  t,
}: {
  lesson: GrammarLesson;
  lang: "en" | "ca";
  level: string;
  variant?: string;
  prefs: VoicePrefs;
  t: Translator;
}) {
  const [phase, setPhase] = useState<"intro" | "running" | "done">("intro");
  const [round, setRound] = useState(0);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);
  const [feedback, setFeedback] = useState<DrillFeedback | null>(null);
  const [oral, setOral] = useState<OralItem[] | null>(null);
  const box = useRef<HTMLDivElement>(null);

  const builds = useMemo(() => buildItems(lesson, `r${round}`), [lesson, round]);
  const fallback = useMemo(
    () => fallbackOral(lesson, builds.map((b) => b.target), t("grammarVoice.sayItIn")),
    [lesson, builds, t]
  );
  const orals = oral && oral.length >= 2 ? oral.slice(0, 3) : oral ? fallback : null;
  const steps: Step[] = [
    ...builds.map((_, i) => ({ kind: "build" as const, i })),
    ...(orals ?? fallback).map((_, i) => ({ kind: "oral" as const, i })),
  ];

  // La IA prepara los drills orales en cuanto empieza la práctica.
  useEffect(() => {
    if (phase !== "running") return;
    let cancelled = false;
    prepareOral({ lesson, lang, level })
      .then((items) => !cancelled && setOral(items))
      .catch(() => !cancelled && setOral([]));
    return () => {
      cancelled = true;
    };
  }, [phase, round, lesson, lang, level]);

  useEffect(() => () => stopSpeech(), []);

  function begin() {
    setOral(null);
    setIndex(0);
    setResults([]);
    setFeedback(null);
    setPhase("running");
  }

  function report(correct: boolean, fb: DrillFeedback) {
    setResults((r) => [...r, correct]);
    setFeedback(fb);
  }

  function next() {
    stopSpeech();
    setFeedback(null);
    if (index + 1 >= steps.length) setPhase("done");
    else setIndex((i) => i + 1);
    box.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const right = results.filter(Boolean).length;

  if (phase === "intro") {
    return (
      <div className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        <Maica mood="talking" size={64} className="shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-bold">{t("grammarVoice.introTitle")}</p>
          <p className="mt-1 text-sm text-paper-muted">{t("grammarVoice.introSub")}</p>
          <ul className="mt-3 flex flex-wrap gap-2 text-xs">
            <li className="inline-flex items-center gap-1.5 rounded-full bg-sky/15 px-3 py-1 text-sky">
              <Blocks size={13} aria-hidden /> {t("grammarVoice.chipBuild")}
            </li>
            <li className="inline-flex items-center gap-1.5 rounded-full bg-coral/15 px-3 py-1 text-coral">
              <Mic size={13} aria-hidden /> {t("grammarVoice.chipSay")}
            </li>
          </ul>
        </div>
        <button type="button" onClick={begin} className="btn-coral shrink-0 py-3">
          <AudioLines size={17} aria-hidden /> {t("grammarVoice.start")}
        </button>
      </div>
    );
  }

  if (phase === "done") {
    const total = steps.length;
    return (
      <div className="card p-5 text-center">
        <Maica mood={right >= total - 1 ? "celebrating" : "happy"} size={80} className="mx-auto" />
        <p className="mt-2 font-display text-xl font-extrabold">{t("grammarVoice.doneTitle", { a: right, b: total })}</p>
        <p className="mt-1 text-sm text-paper-muted">{right >= total - 1 ? t("grammarVoice.doneGreat") : t("grammarVoice.doneKeep")}</p>
        <button
          type="button"
          onClick={() => {
            setRound((r) => r + 1);
            begin();
          }}
          className="btn-ghost mt-4"
        >
          <RotateCcw size={15} aria-hidden /> {t("grammarVoice.again")}
        </button>
      </div>
    );
  }

  const step = steps[Math.min(index, steps.length - 1)];
  const locked = feedback !== null;

  return (
    <div ref={box} className="card scroll-mt-4 p-5">
      {/* Progreso en ladrillos. */}
      <div className="mb-5 flex gap-1.5" role="progressbar" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={results.length} aria-label={t("session.progress", { n: index + 1, total: steps.length })}>
        {steps.map((_, i) => (
          <span
            key={i}
            className={`h-2.5 flex-1 rounded-[3px] transition-colors ${
              i < results.length ? (results[i] ? "bg-mint" : "bg-rose") : i === index ? "bg-coral/50" : "bg-ink-600"
            }`}
          />
        ))}
      </div>

      <div key={`${round}-${index}`} className="drill-enter">
        {step.kind === "build" ? (
          <>
            <BuildDrill target={builds[step.i].target} tiles={builds[step.i].tiles} prefs={prefs} t={t} locked={locked} onReport={report} />
            {builds[step.i].es && <p className="mt-4 text-center text-xs text-paper-faint">{builds[step.i].es}</p>}
          </>
        ) : orals ? (
          <OralDrill
            item={orals[step.i]}
            lang={lang}
            level={level}
            variant={variant}
            lessonTitle={lesson.title}
            prefs={prefs}
            t={t}
            locked={locked}
            onReport={report}
          />
        ) : (
          <p className="flex items-center justify-center gap-2 py-12 text-paper-muted" role="status">
            <Loader2 size={18} className="animate-spin" aria-hidden /> {t("grammarVoice.preparing")}
          </p>
        )}
      </div>

      {feedback && <FeedbackSheet key={index} feedback={feedback} prefs={prefs} t={t} onContinue={next} />}
    </div>
  );
}
