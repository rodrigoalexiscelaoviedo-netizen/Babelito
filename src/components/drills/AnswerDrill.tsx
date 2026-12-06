import { useEffect, useRef, useState } from "react";
import { Languages, Loader2, RotateCcw, Send, Volume2, Keyboard } from "lucide-react";
import type { VoicePrefs } from "../../lib/useVoicePrefs";
import { judgeAnswer, type AnswerPrompt } from "../../lib/voiceSession";
import { micErrorMessage, useSpokenAttempt } from "../../lib/useSpokenAttempt";
import { haptic } from "../Confetti";
import Maica from "../Maica";
import { DrillHeading, Interim, MicButton, say, praise, type Report, type Translator } from "./parts";

/**
 * El coach hace una pregunta en voz alta y la persona responde hablando, usando
 * la frase (o la palabra) del día. La IA dice si la usó y propone la versión
 * natural de SU respuesta. Sin micrófono, se puede escribir.
 */
export default function AnswerDrill({
  target,
  gloss,
  about,
  prompt,
  loadingPrompt,
  lang,
  level,
  variant,
  prefs,
  t,
  locked,
  onReport,
}: {
  target: string;
  gloss: string;
  about: "chunk" | "word";
  /** null mientras la IA prepara la pregunta; si falla, una pregunta genérica. */
  prompt: AnswerPrompt | null;
  loadingPrompt: boolean;
  lang: "en" | "ca";
  level: string;
  variant?: string;
  prefs: VoicePrefs;
  t: Translator;
  locked: boolean;
  onReport: Report;
}) {
  const attempt = useSpokenAttempt({ lang, variant, mode: "turn" });
  const [showEs, setShowEs] = useState(false);
  const [judging, setJudging] = useState(false);
  const [error, setError] = useState("");
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState("");
  const asked = useRef("");

  const fallback: AnswerPrompt = {
    question: t(about === "word" ? "session.fallbackWordQ" : "session.fallbackQ"),
    questionEs: t(about === "word" ? "session.fallbackWordQEs" : "session.fallbackQEs"),
    model: target,
  };
  const p = prompt ?? (loadingPrompt ? null : fallback);

  // La pregunta se oye sola cuando llega.
  useEffect(() => {
    if (!p || asked.current === p.question) return;
    asked.current = p.question;
    const tm = setTimeout(() => say(p.question, prefs), 300);
    return () => clearTimeout(tm);
  }, [p, prefs]);

  async function evaluate(transcript: string) {
    if (!p) return;
    setJudging(true);
    const v = await judgeAnswer({ lang, level, question: p.question, target, transcript, model: p.model });
    setJudging(false);
    const good = v.used && v.ok;
    haptic(good ? 14 : [10, 40, 10]);
    onReport(good, {
      tone: good ? "good" : "almost",
      title: good ? praise(t) : v.used ? t("session.almost") : t("session.notUsed", { target }),
      body: (
        <>
          <p className="opacity-80">
            {t("session.youSaid")}: “{transcript}”
          </p>
          {v.better && (
            <p className="mt-1">
              {t("session.better")}: <strong>{v.better}</strong>
            </p>
          )}
          {v.tipEs && <p className="mt-1 text-sm opacity-90">{v.tipEs}</p>}
        </>
      ),
      listen: v.better || undefined,
    });
  }

  function startTalking() {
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
      <DrillHeading title={t("session.answerTitle")} sub={about === "word" ? t("session.answerSubWord") : t("session.answerSub")} />

      {/* La pregunta del coach, como un globo de diálogo. */}
      <div className="mb-5 flex items-end gap-3">
        <Maica mood={judging ? "thinking" : attempt.recording ? "curious" : "talking"} size={64} className="shrink-0" />
        <div className="msg-in-left relative min-w-0 flex-1 rounded-2xl rounded-bl-md bg-ink-700 px-4 py-3 shadow-[var(--card-shadow)]">
          {p ? (
            <>
              <p className="text-lg font-semibold leading-snug" lang={lang}>
                {p.question}
              </p>
              {showEs && p.questionEs && <p className="mt-1 text-sm text-paper-muted">{p.questionEs}</p>}
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" onClick={() => say(p.question, prefs)} className="chip-btn" aria-label={t("session.hearAgain")}>
                  <Volume2 size={14} aria-hidden /> {t("session.hearAgain")}
                </button>
                {p.questionEs && (
                  <button type="button" onClick={() => setShowEs((v) => !v)} className="chip-btn" aria-pressed={showEs}>
                    <Languages size={14} aria-hidden /> {showEs ? t("session.hideSpanish") : t("session.showSpanish")}
                  </button>
                )}
              </div>
            </>
          ) : (
            <p className="flex items-center gap-2 text-sm text-paper-muted" role="status">
              <Loader2 size={15} className="animate-spin" aria-hidden /> {t("session.coachThinking")}
            </p>
          )}
        </div>
      </div>

      {/* Qué tiene que usar. */}
      <div className="mb-7 rounded-2xl border-2 border-dashed border-gold/60 px-4 py-3 text-center">
        <p className="text-xs font-semibold text-gold">{t("session.use")}</p>
        <p className="font-display text-lg font-bold" lang={lang}>
          {target}
        </p>
        {gloss && <p className="text-xs text-paper-muted">{gloss}</p>}
      </div>

      {judging ? (
        <p className="flex items-center justify-center gap-2 py-8 text-paper-muted" role="status">
          <Loader2 size={18} className="animate-spin" aria-hidden /> {t("session.checking")}
        </p>
      ) : canSpeak ? (
        <>
          <MicButton recording={attempt.recording} busy={attempt.busy} disabled={!p || locked} onStart={startTalking} onStop={attempt.stop} t={t} />
          <div className="mt-3">{attempt.recording && <Interim text={attempt.interim} t={t} />}</div>
          {error && (
            <p className="mt-3 text-center text-sm text-rose" role="alert">
              {error}
            </p>
          )}
          {!attempt.recording && !locked && (
            <div className="mt-5 flex justify-center gap-4 text-sm">
              {error && (
                <button type="button" className="inline-flex items-center gap-1.5 text-paper-muted hover:text-paper" onClick={startTalking}>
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
          <label className="sr-only" htmlFor="answer-typed">
            {t("session.typeInstead")}
          </label>
          <input
            id="answer-typed"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            disabled={!p || locked}
            className="input min-w-0 flex-1"
            autoComplete="off"
            lang={lang}
          />
          <button type="submit" disabled={!typed.trim() || !p || locked} className="btn-coral inline-flex items-center gap-1.5 px-4 disabled:opacity-40">
            <Send size={16} aria-hidden /> {t("session.send")}
          </button>
        </form>
      )}
    </div>
  );
}
