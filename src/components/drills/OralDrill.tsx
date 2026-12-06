import { useEffect, useRef, useState } from "react";
import { Keyboard, Loader2, RotateCcw, Send, Volume2 } from "lucide-react";
import type { VoicePrefs } from "../../lib/useVoicePrefs";
import { judgeOral, type OralItem } from "../../lib/grammarVoice";
import { micErrorMessage, useSpokenAttempt } from "../../lib/useSpokenAttempt";
import { haptic } from "../Confetti";
import { DrillHeading, Interim, MicButton, say, praise, type Report, type Translator } from "./parts";

/**
 * Drill oral de gramática: una consigna corta ("Decilo en negativo"), una frase
 * de partida y la respuesta dicha en voz alta. La IA acepta cualquier respuesta
 * correcta, no solo la modelo. Sin micrófono, se puede escribir.
 */
export default function OralDrill({
  item,
  lang,
  level,
  variant,
  lessonTitle,
  prefs,
  t,
  locked,
  onReport,
}: {
  item: OralItem;
  lang: "en" | "ca";
  level: string;
  variant?: string;
  lessonTitle: string;
  prefs: VoicePrefs;
  t: Translator;
  locked: boolean;
  onReport: Report;
}) {
  const attempt = useSpokenAttempt({ lang, variant, mode: "turn" });
  const [judging, setJudging] = useState(false);
  const [error, setError] = useState("");
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState("");
  const played = useRef(false);

  useEffect(() => {
    if (!item.cueSpoken || played.current) return;
    played.current = true;
    const tm = setTimeout(() => say(item.cue, prefs), 350);
    return () => clearTimeout(tm);
  }, [item, prefs]);

  async function evaluate(transcript: string) {
    setJudging(true);
    const v = await judgeOral({ lang, level, lessonTitle, item, transcript });
    setJudging(false);
    haptic(v.ok ? 14 : [10, 40, 10]);
    onReport(v.ok, {
      tone: v.ok ? "good" : "wrong",
      title: v.ok ? praise(t) : t("session.wrong"),
      body: (
        <>
          <p className="opacity-80">
            {t("session.youSaid")}: “{transcript}”
          </p>
          {(!v.ok || v.better !== transcript) && (
            <p className="mt-1">
              {v.ok ? t("session.better") : t("session.correctWas")}: <strong>{v.better}</strong>
            </p>
          )}
          {v.tipEs && <p className="mt-1 text-sm opacity-90">{v.tipEs}</p>}
        </>
      ),
      listen: v.better,
    });
  }

  function start() {
    setError("");
    attempt.start({
      onDone: ({ text, errorCode }) => {
        if (!text) {
          setError(micErrorMessage(errorCode));
          return;
        }
        void evaluate(text);
      },
    });
  }

  const canSpeak = attempt.supported && !typing;

  return (
    <div>
      <DrillHeading title={item.taskEs} sub={t("grammarVoice.oralSub")} />

      <div className="card mb-7 flex items-center gap-3 p-5">
        <p className="min-w-0 flex-1 font-display text-xl font-bold leading-snug" lang={item.cueSpoken ? lang : "es"}>
          {item.cue}
        </p>
        {item.cueSpoken && (
          <button type="button" onClick={() => say(item.cue, prefs)} className="chip-btn shrink-0" aria-label={t("session.listen")}>
            <Volume2 size={15} aria-hidden />
          </button>
        )}
      </div>

      {judging ? (
        <p className="flex items-center justify-center gap-2 py-8 text-paper-muted" role="status">
          <Loader2 size={18} className="animate-spin" aria-hidden /> {t("session.checking")}
        </p>
      ) : canSpeak ? (
        <>
          <MicButton recording={attempt.recording} busy={attempt.busy} disabled={locked} onStart={start} onStop={attempt.stop} t={t} />
          <div className="mt-3">{attempt.recording && <Interim text={attempt.interim} t={t} />}</div>
          {error && (
            <p className="mt-3 text-center text-sm text-rose" role="alert">
              {error}
            </p>
          )}
          {!attempt.recording && !locked && (
            <div className="mt-5 flex justify-center gap-4 text-sm">
              {error && (
                <button type="button" className="inline-flex items-center gap-1.5 text-paper-muted hover:text-paper" onClick={start}>
                  <RotateCcw size={14} aria-hidden /> {t("session.retry")}
                </button>
              )}
              <button type="button" className="inline-flex items-center gap-1.5 text-paper-muted hover:text-paper" onClick={() => setTyping(true)}>
                <Keyboard size={14} aria-hidden /> {t("session.typeInstead")}
              </button>
            </div>
          )}
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (typed.trim() && !locked) void evaluate(typed.trim());
          }}
          className="flex gap-2"
        >
          <label className="sr-only" htmlFor="oral-typed">
            {t("session.typeInstead")}
          </label>
          <input
            id="oral-typed"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            disabled={locked}
            className="input min-w-0 flex-1"
            autoComplete="off"
            lang={lang}
          />
          <button type="submit" disabled={!typed.trim() || locked} className="btn-coral inline-flex items-center gap-1.5 px-4 disabled:opacity-40">
            <Send size={16} aria-hidden /> {t("session.send")}
          </button>
        </form>
      )}
    </div>
  );
}
