import { Mic, Square, Volume2, Snail, Loader2 } from "lucide-react";
import type { ReactNode } from "react";
import { speak, stopSpeech } from "../../lib/speech";
import type { VoicePrefs } from "../../lib/useVoicePrefs";

export type Tone = "good" | "almost" | "wrong";

export interface DrillFeedback {
  tone: Tone;
  title: string;
  /** Detalle: respuesta correcta, consejo, lo que dijo. */
  body?: ReactNode;
  /** Texto para escuchar desde el panel (la versión correcta). */
  listen?: string;
}

/** Cada ejercicio avisa una sola vez si acertó y qué mostrar en el panel de abajo. */
export type Report = (correct: boolean, feedback: DrillFeedback) => void;

export type Translator = (key: string, opts?: Record<string, unknown>) => string;

let praiseTurn = 0;
/** Un elogio distinto cada vez (rota la lista; sin azar en el render). */
export function praise(t: Translator): string {
  const list = t("session.good", { returnObjects: true }) as unknown as string[];
  praiseTurn = (praiseTurn + 1) % Math.max(1, list.length);
  return Array.isArray(list) ? list[praiseTurn] : String(list);
}

export function say(text: string, prefs: VoicePrefs, opts: { slow?: boolean; onEnd?: () => void } = {}) {
  speak(text, {
    voiceName: prefs.voiceName ?? undefined,
    rate: opts.slow ? 0.7 : prefs.voiceRate ?? 0.95,
    lang: prefs.voiceAccent,
    onEnd: opts.onEnd,
  });
}

/** Encabezado de cada ejercicio: qué hacer, en una línea grande y una chica. */
export function DrillHeading({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mb-6">
      <h2 className="font-display text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">{title}</h2>
      {sub && <p className="mt-1.5 text-paper-muted">{sub}</p>}
    </div>
  );
}

/** Botón grande de parlante + uno chico de "más lento". */
export function ListenButtons({
  text,
  prefs,
  t,
  big = true,
}: {
  text: string;
  prefs: VoicePrefs;
  t: Translator;
  big?: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={() => say(text, prefs)}
        className={`press grid shrink-0 place-items-center rounded-2xl bg-sky text-ink-900 shadow-[0_4px_0_rgb(var(--sky)/0.45)] transition active:translate-y-[3px] active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky/40 ${big ? "h-20 w-20" : "h-12 w-12"}`}
        aria-label={t("session.listen")}
      >
        <Volume2 size={big ? 34 : 22} aria-hidden />
      </button>
      <button
        type="button"
        onClick={() => say(text, prefs, { slow: true })}
        className="press grid h-12 w-12 shrink-0 place-items-center rounded-2xl border-2 border-ink-600 bg-ink-800 text-paper-muted transition hover:text-paper focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky/40"
        aria-label={t("session.slow")}
      >
        <Snail size={22} aria-hidden />
      </button>
    </div>
  );
}

/**
 * El micrófono grande. Mientras graba, late y muestra un anillo que se expande;
 * al tocarlo de nuevo se termina el turno.
 */
export function MicButton({
  recording,
  busy,
  disabled,
  onStart,
  onStop,
  t,
}: {
  recording: boolean;
  busy: boolean;
  disabled?: boolean;
  onStart: () => void;
  onStop: () => void;
  t: Translator;
}) {
  const label = busy ? t("session.scoring") : recording ? t("session.tapToStop") : t("session.tapToSpeak");
  return (
    <div className="flex flex-col items-center gap-3">
      <button
        type="button"
        disabled={disabled || busy}
        onClick={() => {
          if (recording) onStop();
          else {
            stopSpeech();
            onStart();
          }
        }}
        aria-pressed={recording}
        aria-label={label}
        className={`relative grid h-24 w-24 place-items-center rounded-full text-ink-900 transition-transform duration-200 ease-spring focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-coral/40 disabled:opacity-60 ${
          recording ? "scale-105 bg-rose" : "bg-coral shadow-[0_6px_0_rgb(var(--coral-deep))] active:translate-y-[4px] active:shadow-none"
        }`}
      >
        {recording && <span className="mic-ring absolute inset-0 rounded-full" aria-hidden />}
        {busy ? <Loader2 size={36} className="animate-spin" aria-hidden /> : recording ? <Square size={30} fill="currentColor" aria-hidden /> : <Mic size={38} aria-hidden />}
      </button>
      <p className="text-sm font-semibold text-paper-muted" aria-live="polite">
        {label}
      </p>
    </div>
  );
}

/** Texto en vivo de lo que el navegador está oyendo. */
export function Interim({ text, t }: { text: string; t: Translator }) {
  return (
    <p className="min-h-[1.5rem] text-center text-sm italic text-paper-muted" aria-live="polite">
      {text || t("session.listening")}
    </p>
  );
}
