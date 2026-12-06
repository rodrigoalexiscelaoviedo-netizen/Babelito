import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, X } from "lucide-react";
import type { VoicePrefs } from "../../lib/useVoicePrefs";
import { haptic } from "../Confetti";
import { DrillHeading, ListenButtons, say, praise, type Report, type Translator } from "./parts";

/**
 * Escuchar y elegir: el significado de la frase, cuál de dos palabras parecidas
 * se oyó, o qué se dijo en habla rápida. Se evalúa al tocar (sin botón Comprobar).
 */
export default function ChoiceDrill({
  title,
  sub,
  audio,
  options,
  answer,
  big = false,
  explain,
  prefs,
  t,
  locked,
  onReport,
}: {
  title: string;
  sub: string;
  audio: string;
  options: string[];
  answer: number;
  /** Opciones como palabras sueltas grandes (pares mínimos). */
  big?: boolean;
  /** Qué explicar en el panel después de responder. */
  explain?: ReactNode;
  prefs: VoicePrefs;
  t: Translator;
  locked: boolean;
  onReport: Report;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const played = useRef(false);

  // Se oye una vez al entrar; después, con el parlante.
  useEffect(() => {
    if (played.current) return;
    played.current = true;
    const tm = setTimeout(() => say(audio, prefs), 350);
    return () => clearTimeout(tm);
  }, [audio, prefs]);

  function choose(i: number) {
    if (picked !== null || locked) return;
    setPicked(i);
    const ok = i === answer;
    haptic(ok ? 12 : [10, 40, 10]);
    onReport(ok, {
      tone: ok ? "good" : "wrong",
      title: ok ? praise(t) : t("session.wrong"),
      body: (
        <>
          {!ok && (
            <p>
              {t("session.correctWas")}: <strong>{options[answer]}</strong>
            </p>
          )}
          {explain}
        </>
      ),
      listen: audio,
    });
  }

  return (
    <div>
      <DrillHeading title={title} sub={sub} />
      <div className="mb-8 flex justify-center">
        <ListenButtons text={audio} prefs={prefs} t={t} />
      </div>
      <ul className={big ? "grid grid-cols-2 gap-3" : "space-y-3"} role="list">
        {options.map((opt, i) => {
          const state = picked === null ? "idle" : i === answer ? "right" : i === picked ? "wrong" : "dim";
          return (
            <li key={opt} className="stagger-item" style={{ animationDelay: `${120 + i * 70}ms` }}>
              <button
                type="button"
                onClick={() => choose(i)}
                disabled={picked !== null || locked}
                className={`choice-card flex w-full items-center gap-3 rounded-2xl border-2 px-4 text-left font-semibold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-coral/30 ${
                  big ? "min-h-[5.5rem] justify-center text-center font-display text-2xl" : "min-h-[3.75rem] py-3"
                } ${
                  state === "right"
                    ? "choice-right border-mint bg-mint text-ink-900"
                    : state === "wrong"
                    ? "choice-wrong border-rose bg-rose text-ink-900"
                    : state === "dim"
                    ? "border-ink-600 bg-ink-800 text-paper-faint"
                    : "border-ink-600 bg-ink-800 text-paper hover:border-coral"
                }`}
              >
                <span className="min-w-0 flex-1">{opt}</span>
                {state === "right" && <Check size={20} strokeWidth={3} className="shrink-0 animate-check-pop" aria-hidden />}
                {state === "wrong" && <X size={20} strokeWidth={3} className="shrink-0" aria-hidden />}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
