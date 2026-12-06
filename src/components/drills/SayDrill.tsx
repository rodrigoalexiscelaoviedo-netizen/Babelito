import { useEffect, useRef, useState } from "react";
import { AudioLines } from "lucide-react";
import type { VoicePrefs } from "../../lib/useVoicePrefs";
import { comparePhrases, savePronunciationError } from "../../lib/pronunciation";
import { wordTone, type PronunciationScore } from "../../lib/pronunciationAssess";
import { heardRatio, sayPassed } from "../../lib/voiceSession";
import { micErrorMessage, useSpokenAttempt } from "../../lib/useSpokenAttempt";
import { haptic } from "../Confetti";
import { DrillHeading, Interim, ListenButtons, MicButton, say, praise, type Report, type Translator } from "./parts";

const TONE = { good: "text-mint", fair: "text-gold", poor: "text-rose underline decoration-wavy underline-offset-4" } as const;
const SHORT = new Set(["a", "an", "the", "to", "of", "in", "on", "at", "or", "is", "it", "as", "be", "by", "do", "so", "up", "no", "he", "we", "me", "my"]);

/**
 * Shadowing: escuchar y repetir en voz alta. Aprueba con el puntaje real de
 * pronunciación (si el servidor lo tiene) o con cuánto se entendió. Dos intentos
 * fallidos ofrecen seguir igual: nunca se queda trabado.
 */
export default function SayDrill({
  target,
  soundsLike,
  lang,
  variant,
  userId,
  prefs,
  t,
  locked,
  onReport,
}: {
  target: string;
  soundsLike?: string;
  lang: "en" | "ca";
  variant?: string;
  userId: string;
  prefs: VoicePrefs;
  t: Translator;
  locked: boolean;
  onReport: Report;
}) {
  const attempt = useSpokenAttempt({ lang, variant, mode: "single", accent: prefs.voiceAccent });
  const [tokens, setTokens] = useState<{ word: string; tone: keyof typeof TONE }[] | null>(null);
  const [score, setScore] = useState<PronunciationScore | null>(null);
  const [fails, setFails] = useState(0);
  const [error, setError] = useState("");
  const [heard, setHeard] = useState("");
  const played = useRef(false);

  useEffect(() => {
    if (played.current) return;
    played.current = true;
    const tm = setTimeout(() => say(target, prefs), 350);
    return () => clearTimeout(tm);
  }, [target, prefs]);

  function start() {
    setError("");
    attempt.start({
      reference: target,
      onDone: ({ text, score: sc, errorCode }) => {
        if (!text && !sc) {
          setError(micErrorMessage(errorCode));
          return;
        }
        const cmp = comparePhrases(text, target);
        const az = sc?.words.filter((w) => w.errorType !== "Insertion") ?? [];
        const aligned = az.length === cmp.tokens.length;
        setTokens(
          cmp.tokens.map((tk, i) => ({
            word: tk.word,
            tone: aligned ? (wordTone(az[i]) === "good" ? "good" : wordTone(az[i]) === "fair" ? "fair" : "poor") : tk.ok ? "good" : "poor",
          }))
        );
        setScore(sc);
        setHeard(text);
        const ratio = heardRatio(text, target);
        const pass = sayPassed(ratio, sc?.overall ?? null);
        if (pass) {
          haptic(14);
          onReport(true, {
            tone: "good",
            title: praise(t),
            body: sc ? <p>{t("session.pronunciation", { n: sc.overall })}</p> : undefined,
          });
        } else {
          haptic([10, 40, 10]);
          setFails((f) => f + 1);
          // Las palabras que no salieron quedan para practicar en Sonidos y Errores.
          const missed = cmp.incorrect.filter((w) => w.replace(/[^a-z]/gi, "").length > 3 && !SHORT.has(w.toLowerCase()));
          void Promise.all(missed.slice(0, 3).map((w) => savePronunciationError(userId, w).catch(() => undefined)));
        }
      },
    });
  }

  const supported = attempt.supported;

  return (
    <div>
      <DrillHeading title={t("session.sayTitle")} sub={t("session.saySub")} />

      <div className="card mb-6 p-5">
        <p className="font-display text-2xl font-bold leading-snug" lang={lang}>
          {tokens
            ? tokens.map((tk, i) => (
                <span key={i} className={`${TONE[tk.tone]} transition-colors`}>
                  {tk.word}{" "}
                </span>
              ))
            : target}
        </p>
        {soundsLike && (
          <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-sky/15 px-3 py-1 text-sm text-sky">
            <AudioLines size={15} aria-hidden />
            <span>
              {t("session.soundsLike")}: <strong className="font-semibold">{soundsLike}</strong>
            </span>
          </p>
        )}
        <div className="mt-4">
          <ListenButtons text={target} prefs={prefs} t={t} big={false} />
        </div>
      </div>

      {supported ? (
        <>
          <MicButton recording={attempt.recording} busy={attempt.busy} disabled={locked} onStart={start} onStop={attempt.stop} t={t} />
          <div className="mt-3">{attempt.recording && <Interim text={attempt.interim} t={t} />}</div>
          {score && !attempt.recording && (
            <p className="mt-2 text-center text-sm text-paper-muted">{t("session.pronunciation", { n: score.overall })}</p>
          )}
          {heard && !attempt.recording && !locked && (
            <p className="mt-1 text-center text-xs italic text-paper-faint">
              {t("session.youSaid")}: “{heard}”
            </p>
          )}
          {error && (
            <p className="mt-3 text-center text-sm text-rose" role="alert">
              {error}
            </p>
          )}
          {fails > 0 && !locked && !attempt.recording && (
            <div className="mt-4 text-center" role="status">
              <p className="text-sm text-gold">{t("session.almostSay")}</p>
              {fails >= 2 && (
                <button
                  type="button"
                  className="btn-ghost mt-3"
                  onClick={() =>
                    onReport(false, {
                      tone: "almost",
                      title: t("session.almost"),
                      body: <p>{t("session.keepPractising")}</p>,
                      listen: target,
                    })
                  }
                >
                  {t("session.continueAnyway")}
                </button>
              )}
            </div>
          )}
        </>
      ) : (
        <div className="text-center">
          <p className="mb-4 text-sm text-paper-muted">{t("session.noMic")}</p>
          <button
            type="button"
            className="btn-coral"
            disabled={locked}
            onClick={() => onReport(true, { tone: "good", title: t("session.saidIt") })}
          >
            {t("session.saidIt")}
          </button>
        </div>
      )}
    </div>
  );
}
