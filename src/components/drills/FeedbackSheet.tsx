import { useEffect, useRef } from "react";
import { ArrowRight, Volume2 } from "lucide-react";
import type { VoicePrefs } from "../../lib/useVoicePrefs";
import Maica from "../Maica";
import { say, type DrillFeedback, type Translator } from "./parts";

const LOOK = {
  good: { sheet: "bg-mint text-ink-900", mood: "happy" as const },
  almost: { sheet: "bg-gold-soft text-ongold", mood: "curious" as const },
  wrong: { sheet: "bg-rose text-ink-900", mood: "sad" as const },
};

/**
 * Panel que sube desde abajo después de cada ejercicio: cómo salió, la versión
 * correcta (para escucharla) y el botón para seguir. Enter también sigue.
 */
export default function FeedbackSheet({
  feedback,
  prefs,
  t,
  onContinue,
}: {
  feedback: DrillFeedback;
  prefs: VoicePrefs;
  t: Translator;
  onContinue: () => void;
}) {
  const look = LOOK[feedback.tone];
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    btn.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className={`sheet-up fixed inset-x-0 bottom-0 z-[110] rounded-t-[1.75rem] px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-5 ${look.sheet}`} role="status" aria-live="assertive">
      <div className="mx-auto flex w-full max-w-xl items-start gap-3">
        <Maica mood={look.mood} size={56} className="-mt-1 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-xl font-extrabold">{feedback.title}</p>
          {feedback.body && <div className="mt-1 space-y-0.5 text-[0.95rem] leading-snug">{feedback.body}</div>}
        </div>
        {feedback.listen && (
          <button
            type="button"
            onClick={() => say(feedback.listen!, prefs)}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ink-900/15 transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
            aria-label={t("session.listen")}
          >
            <Volume2 size={20} aria-hidden />
          </button>
        )}
      </div>
      <div className="mx-auto mt-4 w-full max-w-xl">
        <button
          ref={btn}
          type="button"
          onClick={onContinue}
          className="hero-cta w-full text-base"
        >
          {t("session.continue")} <ArrowRight size={18} aria-hidden />
        </button>
      </div>
    </div>
  );
}
