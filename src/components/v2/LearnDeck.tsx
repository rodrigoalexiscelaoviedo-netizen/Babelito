import { useState } from "react";
import { Check, RotateCcw, Volume2 } from "lucide-react";
import type { Situation } from "../../lib/situations";
import { playSound } from "../../lib/gameSound";
import JuiceZone from "./games/JuiceZone";
import ShadowingBlock from "../ShadowingBlock";

type T = (k: string, o?: Record<string, unknown>) => string;

/**
 * Las frases de la sala como mazo: se ve la frase en español, se intenta
 * recordar en inglés y se da vuelta (recuerdo activo). «Creo que la sé» la manda a una prueba sin ayuda; «Otra vez» la manda al final. Al vaciarlo, se guardan en el repaso.
 */
export default function LearnDeck({
  pack,
  t,
  say,
  lang,
  saving,
  saved,
  onSave,
}: {
  pack: Situation;
  t: T;
  say: (text: string) => void;
  lang: string;
  saving: boolean;
  saved: boolean;
  onSave: () => void;
}) {
  // Dos pasadas: «creo que la sé» solo manda la frase a una prueba sin ayuda; recién
  // al acertarla entre tres opciones cuenta como aprendida.
  const [queue, setQueue] = useState<{ i: number; check: boolean }[]>(() => pack.phrases.map((_, i) => ({ i, check: false })));
  const [mastered, setMastered] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [practise, setPractise] = useState(false);
  const [results, setResults] = useState<boolean[]>([]);
  const [combo, setCombo] = useState(0);
  // Cada tarjeta nueva entra montada de frente (sin girar y sin enseñar la respuesta).
  const [turn, setTurn] = useState(0);
  const total = pack.phrases.length;
  const known = mastered;
  const head = queue[0];
  const card = head ? pack.phrases[head.i] : null;
  const checking = !!head?.check;
  const options = (() => {
    if (!head) return [] as { idx: number; text: string }[];
    const n = pack.phrases.length;
    const ids = [head.i];
    for (let j = 1; ids.length < Math.min(3, n) && j < n * 2; j++) {
      const c = (head.i + j * 2 + 1) % n;
      if (!ids.includes(c)) ids.push(c);
    }
    const rotated = ids.slice(1);
    rotated.splice(head.i % ids.length, 0, head.i);
    return rotated.map((idx) => ({ idx, text: pack.phrases[idx].en }));
  })();

  const flip = () => {
    if (flipped || !card || checking) return;
    setFlipped(true);
    setPractise(true);
    // Al dar vuelta, se escucha sola (dentro del toque, así suena también en iPhone).
    say(card.en);
  };
  const advance = (ok: boolean) => {
    const cur = queue[0];
    setFlipped(false);
    setPractise(false);
    setPicked(null);
    setTurn((n) => n + 1);
    if (cur.check) {
      if (ok) {
        setQueue((q) => q.slice(1));
        setMastered((m) => m + 1);
        setResults((r) => [...r, true]);
        setCombo((c) => c + 1);
        playSound(queue.length === 1 ? "celebrate" : "correct");
      } else {
        setQueue((q) => [...q.slice(1), { i: cur.i, check: false }]);
        setCombo(0);
        playSound("tap");
      }
    } else if (ok) {
      setQueue((q) => {
        const rest = q.slice(1);
        rest.splice(Math.min(2, rest.length), 0, { i: cur.i, check: true });
        return rest;
      });
      playSound("tap");
    } else {
      setQueue((q) => [...q.slice(1), { i: cur.i, check: false }]);
      setCombo(0);
      playSound("tap");
    }
  };
  const choose = (idx: number) => {
    if (picked !== null || !card) return;
    setPicked(idx);
    setFlipped(true);
    say(card.en);
    playSound(idx === head.i ? "correct" : "tap");
  };

  return (
    <JuiceZone results={results} combo={combo} className="space-y-5">
      {/* Avance del mazo */}
      <div className="flex items-center gap-3">
        <div className="flex flex-1 gap-1" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={known} aria-label={t("v2.deck.progress", { n: known, total })}>
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={`h-2 flex-1 rounded-sm ${i < known ? "bg-mint" : "bg-ink-600"}`} />
          ))}
        </div>
        <span className="text-xs font-semibold tabular-nums text-paper-muted">
          {known}/{total}
        </span>
      </div>

      {card ? (
        <>
          <div className="deck-scene" aria-live="polite">
            <button
              key={turn}
              type="button"
              onClick={flip}
              className={`deck-card deck-enter relative block h-56 w-full text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-coral ${flipped ? "is-flipped" : ""}`}
              aria-label={flipped ? card.en : t("v2.deck.flipAria", { s: card.es })}
            >
              <span className="deck-face card absolute inset-0 flex flex-col justify-between p-5">
                <span className="eyebrow">{t("v2.deck.front")}</span>
                <span className="font-display text-2xl font-extrabold leading-tight">{card.es}</span>
                <span className="text-xs font-semibold text-paper-muted">{t("v2.deck.flip")}</span>
              </span>
              <span className="deck-face deck-back absolute inset-0 flex flex-col justify-between rounded-2xl bg-coral p-5 text-ink-900 shadow-[var(--btn-coral-shadow)]">
                <span className="text-xs font-semibold opacity-80">{card.es}</span>
                <span className="font-display text-2xl font-extrabold leading-tight">{card.en}</span>
                <span className="flex items-center gap-1.5 text-xs font-semibold opacity-80">
                  <Volume2 size={14} aria-hidden /> {t("v2.deck.listening")}
                </span>
              </span>
            </button>
          </div>

          {checking ? (
            <div className="animate-fade-up space-y-2">
              <p className="text-center text-xs font-semibold text-paper-muted">{t("v2.deck.check")}</p>
              {options.map((o) => {
                const isRight = o.idx === head.i;
                const state = picked === null ? "" : isRight ? "ring-2 ring-mint" : picked === o.idx ? "ring-2 ring-coral" : "opacity-50";
                return (
                  <button key={o.idx} type="button" disabled={picked !== null} onClick={() => choose(o.idx)} className={`btn-ghost w-full justify-start py-3 text-left ${state}`}>
                    {o.text}
                  </button>
                );
              })}
              {picked !== null && (
                <button type="button" className="btn-coral w-full py-3.5 text-base" onClick={() => advance(picked === head.i)}>
                  {t("v2.deck.next")}
                </button>
              )}
            </div>
          ) : flipped ? (
            <div className="animate-fade-up space-y-3">
              <div className="flex gap-2">
                <button type="button" className="btn-ghost" onClick={() => say(card.en)} aria-label={t("sitdetail.listenAria", { s: card.en })}>
                  <Volume2 size={18} aria-hidden />
                </button>
                <button type="button" className="btn-ghost flex-1" onClick={() => setPractise((v) => !v)} aria-expanded={practise}>
                  {t("sitdetail.sayIt")}
                </button>
              </div>
              {practise && <ShadowingBlock text={card.en} lang={lang} label={t("sitdetail.listenRepeat")} />}
              <div className="grid grid-cols-2 gap-2">
                <button type="button" className="btn-ghost py-3.5" onClick={() => advance(false)}>
                  <RotateCcw size={16} aria-hidden /> {t("v2.deck.again")}
                </button>
                <button type="button" className="btn-mint py-3.5" onClick={() => advance(true)}>
                  <Check size={18} aria-hidden /> {t("v2.deck.got")}
                </button>
              </div>
            </div>
          ) : (
            <button type="button" className="btn-coral w-full py-3.5 text-base" onClick={flip}>
              {t("v2.deck.show")}
            </button>
          )}
        </>
      ) : (
        <div className="card animate-fade-up p-6 text-center">
          <p className="font-display text-2xl font-extrabold text-mint">{t("v2.deck.doneTitle")}</p>
          <p className="mx-auto mt-2 max-w-sm text-sm text-paper-muted">{t("v2.deck.doneBody", { p: pack.phrases.length, w: pack.words.length })}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {pack.words.map((w) => (
              <button
                key={w.en}
                type="button"
                onClick={() => say(w.en)}
                className="flex items-center gap-1.5 rounded-full bg-ink-700 px-3 py-1.5 text-sm transition hover:bg-ink-600"
                aria-label={t("sitdetail.listenAria", { s: w.en })}
              >
                <Volume2 size={12} className="text-paper-faint" aria-hidden />
                <span className="font-medium">{w.en}</span>
                <span className="text-xs text-paper-muted">· {w.es}</span>
              </button>
            ))}
          </div>
          <button type="button" className="btn-coral mt-5 w-full py-3.5 text-base" onClick={onSave} disabled={saving || saved}>
            {saving ? t("sitdetail.saving") : saved ? t("v2.deck.saved") : t("sitdetail.addReview")}
          </button>
        </div>
      )}
    </JuiceZone>
  );
}
