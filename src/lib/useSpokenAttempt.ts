/**
 * Un intento hablado: reconoce lo que la persona dice (useSpeechCapture) y, en
 * inglés, graba el audio en paralelo para el puntaje real de pronunciación
 * (Azure). Si Azure no está, el resultado llega igual, sin puntaje.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { useSpeechCapture, type SpeechCaptureMode } from "./useSpeechCapture";
import {
  assessAvailable,
  assessPronunciation,
  startAudioCapture,
  type AudioCapture,
  type PronunciationScore,
} from "./pronunciationAssess";

export interface SpokenResult {
  text: string;
  /** Puntaje de pronunciación (0–100 por palabra y global) o null si no hay. */
  score: PronunciationScore | null;
  errorCode?: string;
}

export interface SpokenAttempt {
  start: (opts: { reference?: string; onDone: (r: SpokenResult) => void }) => void;
  stop: () => void;
  recording: boolean;
  /** Procesando: entre soltar el micrófono y tener el resultado. */
  busy: boolean;
  interim: string;
  supported: boolean;
}

export function micErrorMessage(code: string | undefined): string {
  if (code === "not-allowed" || code === "service-not-allowed") return "Your microphone is blocked. Allow it in your browser (lock icon next to the address) and try again.";
  if (code === "audio-capture") return "No microphone found.";
  if (code === "not-supported") return "This browser can't listen to you. Try Chrome.";
  return "We didn't hear anything. Check your microphone and try again.";
}

export function useSpokenAttempt(opts: {
  lang: "en" | "ca";
  variant?: string;
  mode?: SpeechCaptureMode;
  /** Locale de la voz de referencia para Azure (en-GB / en-US). */
  accent?: string;
}): SpokenAttempt {
  const rec = useSpeechCapture(opts.lang, opts.variant, { mode: opts.mode ?? "turn" });
  const [busy, setBusy] = useState(false);
  const captureRef = useRef<AudioCapture | null>(null);
  const english = opts.lang === "en";

  // Saber de antemano si hay puntaje real: así no se pierde el principio del audio.
  useEffect(() => {
    if (english) void assessAvailable();
  }, [english]);

  useEffect(() => () => captureRef.current?.cancel(), []);

  const start = useCallback<SpokenAttempt["start"]>(
    ({ reference, onDone }) => {
      captureRef.current?.cancel();
      captureRef.current = null;
      const capturePromise: Promise<AudioCapture | null> =
        english && reference ? assessAvailable().then((ok) => (ok ? startAudioCapture() : null)) : Promise.resolve(null);
      void capturePromise.then((c) => {
        captureRef.current = c;
      });

      rec.start(async (text, errorCode) => {
        setBusy(true);
        try {
          const capture = (await capturePromise) ?? captureRef.current;
          captureRef.current = null;
          let score: PronunciationScore | null = null;
          if (capture) {
            const wav = await capture.stop();
            if (wav && reference) score = await assessPronunciation(wav, reference, opts.accent ?? "en-GB");
          }
          onDone({ text: text.trim(), score, errorCode });
        } finally {
          setBusy(false);
        }
      });
    },
    [english, rec, opts.accent]
  );

  return {
    start,
    stop: rec.stop,
    recording: rec.isRecording,
    busy,
    interim: rec.interim,
    supported: rec.supported,
  };
}
