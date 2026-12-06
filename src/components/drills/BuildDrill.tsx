import { useEffect, useRef, useState } from "react";
import type { VoicePrefs } from "../../lib/useVoicePrefs";
import { buildCorrect } from "../../lib/voiceSession";
import { haptic } from "../Confetti";
import { DrillHeading, ListenButtons, say, praise, type Report, type Translator } from "./parts";

/** Escuchar y armar la frase tocando las palabras en orden. Tocar una puesta la devuelve. */
export default function BuildDrill({
  target,
  tiles,
  prefs,
  t,
  locked,
  onReport,
}: {
  target: string;
  tiles: string[];
  prefs: VoicePrefs;
  t: Translator;
  locked: boolean;
  onReport: Report;
}) {
  // Índices de las fichas puestas, en orden.
  const [placed, setPlaced] = useState<number[]>([]);
  const [checked, setChecked] = useState<null | boolean>(null);
  const played = useRef(false);

  useEffect(() => {
    if (played.current) return;
    played.current = true;
    const tm = setTimeout(() => say(target, prefs), 350);
    return () => clearTimeout(tm);
  }, [target, prefs]);

  const frozen = checked !== null || locked;

  function place(i: number) {
    if (frozen || placed.includes(i)) return;
    haptic(6);
    setPlaced((p) => [...p, i]);
  }

  function unplace(i: number) {
    if (frozen) return;
    setPlaced((p) => p.filter((x) => x !== i));
  }

  function check() {
    const ok = buildCorrect(
      placed.map((i) => tiles[i]),
      target
    );
    setChecked(ok);
    haptic(ok ? 12 : [10, 40, 10]);
    onReport(ok, {
      tone: ok ? "good" : "wrong",
      title: ok ? praise(t) : t("session.wrong"),
      body: ok ? undefined : (
        <p>
          {t("session.correctWas")}: <strong>{target}</strong>
        </p>
      ),
      listen: target,
    });
  }

  return (
    <div>
      <DrillHeading title={t("session.buildTitle")} sub={t("session.buildSub")} />
      <div className="mb-6 flex justify-center">
        <ListenButtons text={target} prefs={prefs} t={t} />
      </div>

      {/* La línea donde se arma: cada ficha puesta cae como un ladrillo. */}
      <div
        className={`mb-6 flex min-h-[4.5rem] flex-wrap content-start items-start gap-2 border-b-2 pb-3 ${
          checked === true ? "border-mint" : checked === false ? "border-rose" : "border-ink-600"
        }`}
        aria-label={t("session.buildAnswer")}
        aria-live="polite"
      >
        {placed.length === 0 && <span className="py-3 text-sm text-paper-faint">{t("session.buildEmpty")}</span>}
        {placed.map((i) => (
          <button
            key={i}
            type="button"
            onClick={() => unplace(i)}
            disabled={frozen}
            className="word-tile word-tile-in"
          >
            {tiles[i]}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap justify-center gap-2" role="group" aria-label={t("session.buildPool")}>
        {tiles.map((w, i) => {
          const used = placed.includes(i);
          return (
            <button
              key={i}
              type="button"
              onClick={() => place(i)}
              disabled={used || frozen}
              aria-hidden={used}
              tabIndex={used ? -1 : 0}
              className={`word-tile ${used ? "word-tile-ghost" : ""}`}
            >
              {w}
            </button>
          );
        })}
      </div>

      {checked === null && (
        <button
          type="button"
          onClick={check}
          disabled={placed.length !== tiles.length || locked}
          className="btn-coral mt-8 w-full py-3.5 text-base disabled:opacity-40"
        >
          {t("session.check")}
        </button>
      )}
    </div>
  );
}
