import { useEffect, useMemo, useRef, useState } from "react";
import { Play, RotateCcw, Volume2 } from "lucide-react";
import type { Situation } from "../../lib/situations";
import { playSound } from "../../lib/gameSound";
import { stopSpeech } from "../../lib/speech";
import JuiceZone from "./games/JuiceZone";

type T = (k: string, o?: Record<string, unknown>) => string;
type Say = (text: string, onEnd?: () => void, alt?: boolean) => void;

/** Orden fijo pero mezclado (sin azar en el render). */
function mix<T>(items: T[], seed: number): T[] {
  return items
    .map((v, i) => ({ v, k: ((i + 1) * 7919 + seed * 104729) % 997 }))
    .sort((a, b) => a.k - b.k)
    .map((x) => x.v);
}

/**
 * Escuchar como escena: la conversación avanza sola, una línea por vez y con
 * voz. Cuando te toca, eliges qué contestar entre tus frases del diálogo (hay
 * que entender lo que te dijeron). Al terminar, el paso queda hecho.
 */
export default function ListenScene({ pack, t, say, done, onDone }: { pack: Situation; t: T; say: Say; done: boolean; onDone: () => void }) {
  const lines = pack.dialogue.lines;
  const mine = useMemo(() => lines.filter((l) => l.who === "you").map((l) => l.en), [lines]);
  const [started, setStarted] = useState(false);
  const [shown, setShown] = useState(0);
  const [waiting, setWaiting] = useState(false); // esperando tu respuesta
  const [wrong, setWrong] = useState<string[]>([]);
  const [results, setResults] = useState<boolean[]>([]);
  const [combo, setCombo] = useState(0);
  const token = useRef(0);
  const marked = useRef(done);
  const end = useRef<HTMLDivElement>(null);
  const finished = shown >= lines.length;

  // Avanza a la línea siguiente cuando termina el audio (o por tiempo, si la voz no avisa).
  const playLine = (i: number) => {
    const my = ++token.current;
    const line = lines[i];
    const next = () => {
      if (token.current !== my) return;
      token.current++;
      window.setTimeout(() => reveal(i + 1), 280);
    };
    say(line.en, next, line.who === "other");
    window.setTimeout(next, 1400 + line.en.split(" ").length * 420);
  };

  const reveal = (i: number) => {
    if (i >= lines.length) {
      setShown(lines.length);
      setWaiting(false);
      return;
    }
    if (lines[i].who === "you" && mine.length > 1) {
      setShown(i);
      setWaiting(true);
      setWrong([]);
      return;
    }
    setShown(i + 1);
    playLine(i);
  };

  const start = () => {
    playSound("tap");
    setStarted(true);
    setResults([]);
    setCombo(0);
    reveal(0);
  };

  const replay = () => {
    stopSpeech();
    token.current++;
    setShown(0);
    setWaiting(false);
    start();
  };

  const choose = (text: string) => {
    const line = lines[shown];
    if (!waiting || !line) return;
    if (text === line.en) {
      setWaiting(false);
      setResults((r) => [...r, true]);
      setCombo((c) => c + 1);
      setShown(shown + 1);
      playLine(shown);
    } else {
      setWrong((w) => [...w, text]);
      setResults((r) => [...r, false]);
      setCombo(0);
      playSound("wrong");
    }
  };

  useEffect(() => {
    if (finished && started && !marked.current) {
      marked.current = true;
      playSound("celebrate");
      onDone();
    }
  }, [finished, started, onDone]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [shown, waiting]);

  useEffect(
    () => () => {
      token.current++;
      stopSpeech();
    },
    []
  );

  const choices = waiting ? mix([lines[shown].en, ...mine.filter((m) => m !== lines[shown].en).slice(0, 2)], shown) : [];

  return (
    <JuiceZone results={results} combo={combo} className="space-y-4">
      <p className="text-sm text-paper-muted">{t("v2.listen.intro", { r: pack.dialogue.otherRole.toLowerCase() })}</p>

      <ul className="space-y-2" aria-live="polite">
        {lines.slice(0, shown).map((l, i) => (
          <li key={i} className={`flex ${l.who === "you" ? "justify-end msg-in-right" : "justify-start msg-in-left"}`}>
            <div className={`max-w-[88%] rounded-2xl px-4 py-2.5 ${l.who === "you" ? "bg-coral text-ink-900" : "card"}`}>
              <p className={`mb-0.5 text-[11px] font-semibold ${l.who === "you" ? "text-ink-900/70" : "text-paper-faint"}`}>
                {l.who === "you" ? t("sitdetail.you") : pack.dialogue.otherRole}
              </p>
              <div className="flex items-start gap-2">
                <p className="flex-1">{l.en}</p>
                <button type="button" onClick={() => say(l.en, undefined, l.who === "other")} className="mt-0.5 opacity-70 hover:opacity-100" aria-label={t("sitdetail.listenAria", { s: l.en })}>
                  <Volume2 size={14} aria-hidden />
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      {!started && (
        <button type="button" onClick={start} className="btn-coral w-full py-3.5 text-base">
          <Play size={18} aria-hidden /> {t("v2.listen.start")}
        </button>
      )}

      {waiting && (
        <div className="card animate-fade-up p-4">
          <p className="mb-3 text-xs font-semibold text-paper-muted">{t("v2.listen.yourTurn")}</p>
          <div className="space-y-2">
            {choices.map((c) => {
              const bad = wrong.includes(c);
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => choose(c)}
                  disabled={bad}
                  className={`w-full rounded-xl border p-3 text-left text-sm font-medium transition ${
                    bad ? "border-rose/50 bg-rose/5 text-paper-faint line-through" : "border-ink-600 bg-ink-800 hover:border-coral hover:bg-ink-700"
                  }`}
                >
                  {c}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {finished && started && (
        <div className="card animate-fade-up p-5 text-center">
          <p className="font-display text-xl font-extrabold text-mint">{t("v2.listen.doneTitle")}</p>
          <p className="mt-1 text-sm text-paper-muted">{t("v2.listen.doneBody")}</p>
          <button type="button" onClick={replay} className="btn-ghost mt-4 w-full">
            <RotateCcw size={16} aria-hidden /> {t("v2.listen.replay")}
          </button>
        </div>
      )}
      <div ref={end} />
    </JuiceZone>
  );
}
