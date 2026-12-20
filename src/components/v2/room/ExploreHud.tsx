import { useCallback, useMemo, useState } from "react";
import { Check, Eye, Headphones, Volume2 } from "lucide-react";
import { challengeOrder, roomFinds, targetWord, type RoomFind } from "../../../lib/roomObjects";
import { playSound } from "../../../lib/gameSound";
import { haptic } from "../../Confetti";
import type { ExploreView } from "../world/ImmersiveRoom";
import { HudPanel, type Say, type T } from "./StepHuds";

type Phase = "discover" | "challenge" | "done";

export interface Explore {
  view: ExploreView;
  phase: Phase;
  finds: RoomFind[];
  found: string[];
  last: { key: string; ok: boolean } | null;
  target: RoomFind | null;
  index: number;
  firstTry: number;
  hint: boolean;
  /** Objetos cuya palabra te toca repasar hoy. */
  due: string[];
  word: (f: RoomFind) => string;
  startChallenge: () => void;
  replay: () => void;
  showHint: () => void;
  reset: () => void;
}

/**
 * «Mirar alrededor»: primero descubres (tocas un objeto y la sala te dice su
 * nombre), luego el desafío de escuchar: oyes una palabra y tocas el objeto.
 * Nombrar lo que ves y encontrar lo que oyes es el bucle de Noun Town y
 * Lingotopia, pero dentro de la sala de la situación.
 */
export function useExplore(situationId: string, learning: string | null | undefined, say: Say, dueWords: string[] = [], onComplete?: () => void): Explore {
  const finds = useMemo(() => roomFinds(situationId), [situationId]);
  const [phase, setPhase] = useState<Phase>("discover");
  const [found, setFound] = useState<string[]>([]);
  const [last, setLast] = useState<{ key: string; ok: boolean } | null>(null);
  const [queue, setQueue] = useState<RoomFind[]>([]);
  const [index, setIndex] = useState(0);
  const [solved, setSolved] = useState<string[]>([]);
  const [missed, setMissed] = useState(false);
  const [firstTry, setFirstTry] = useState(0);
  const [hint, setHint] = useState(false);

  const word = useCallback((f: RoomFind) => targetWord(f.word, learning), [learning]);
  const target = phase === "challenge" ? (queue[index] ?? null) : null;

  const onFind = useCallback(
    (key: string) => {
      const f = finds.find((x) => x.key === key);
      if (!f) return;
      if (phase === "discover") {
        // La voz arranca en el propio toque (iOS no deja hablar fuera de un gesto).
        say(word(f));
        haptic(10);
        playSound(found.includes(key) ? "tap" : "brick");
        setLast({ key, ok: true });
        if (!found.includes(key)) setFound((xs) => [...xs, key]);
        return;
      }
      if (phase !== "challenge" || !target) return;
      if (key === target.key) {
        playSound("correct");
        haptic([10, 40, 10]);
        if (!missed) setFirstTry((n) => n + 1);
        setSolved((xs) => [...xs, key]);
        setLast({ key, ok: true });
        setMissed(false);
        setHint(false);
        const nextT = queue[index + 1];
        if (nextT) {
          say(word(nextT));
          setIndex((i) => i + 1);
        } else {
          playSound("celebrate");
          setPhase("done");
          onComplete?.();
        }
      } else {
        // Fallar también enseña: la sala dice qué has tocado.
        playSound("wrong");
        haptic(30);
        say(word(f), undefined, true);
        setMissed(true);
        setLast({ key, ok: false });
      }
    },
    [finds, phase, found, target, missed, queue, index, say, word, onComplete]
  );

  const startChallenge = () => {
    const q = challengeOrder(finds, Date.now() % 233280);
    setQueue(q);
    setIndex(0);
    setSolved([]);
    setFirstTry(0);
    setMissed(false);
    setHint(false);
    setLast(null);
    setPhase("challenge");
    if (q[0]) say(word(q[0]));
  };

  const due = useMemo(() => finds.filter((f) => dueWords.includes(word(f).toLowerCase())).map((f) => f.key), [finds, dueWords, word]);
  const labels = useMemo(() => {
    const out: Record<string, [string, string]> = {};
    const show = phase === "discover" ? found : phase === "challenge" ? solved : finds.map((f) => f.key);
    for (const f of finds) if (show.includes(f.key)) out[f.key] = [word(f), learning === "ca" ? "" : f.word.es];
    // En el desafío, lo que tocas por error también se etiqueta un momento.
    if (phase === "challenge" && last && !last.ok) {
      const f = finds.find((x) => x.key === last.key);
      if (f) out[f.key] = [word(f), "✗"];
    }
    return out;
  }, [phase, found, solved, finds, word, learning, last]);

  return {
    view: { finds, labels, sparkles: phase === "discover" ? finds.filter((f) => !found.includes(f.key)).map((f) => f.key) : [], dueKeys: phase === "discover" ? due : [], onFind },
    phase,
    finds,
    found,
    last,
    target,
    index,
    firstTry,
    hint,
    due,
    word,
    startChallenge,
    replay: () => target && say(word(target)),
    showHint: () => setHint(true),
    reset: () => {
      setPhase("discover");
      setLast(null);
    },
  };
}

export function ExploreHud({ ex, t, say, onSave, saving, saved, onExit }: { ex: Explore; t: T; say: Say; onSave: () => void; saving: boolean; saved: boolean; onExit: () => void }) {
  const total = ex.finds.length;
  const lastFind = ex.last ? ex.finds.find((f) => f.key === ex.last?.key) : null;

  if (ex.phase === "discover") {
    const all = ex.found.length === total;
    return (
      <HudPanel label={t("v2.explore.aria")}>
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="text-sm text-paper-muted">{all ? t("v2.explore.allFound") : ex.due.length > 0 ? t("v2.explore.dueHint", { n: ex.due.length }) : t("v2.explore.discover")}</p>
          <span className="shrink-0 rounded-full bg-ink-700 px-2.5 py-1 text-xs font-bold text-gold-soft" aria-live="polite">
            {t("v2.explore.count", { n: ex.found.length, total })}
          </span>
        </div>
        <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-ink-700" aria-hidden>
          <div className="h-full rounded-full bg-gold-soft transition-all duration-500" style={{ width: `${(ex.found.length / total) * 100}%` }} />
        </div>
        {lastFind && (
          <div className="mb-3 flex items-center gap-3 rounded-2xl bg-ink-800/80 p-3 ring-1 ring-ink-600" aria-live="polite">
            <button type="button" onClick={() => say(ex.word(lastFind))} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-coral text-ink-900" aria-label={t("sitdetail.listenAria", { s: ex.word(lastFind) })}>
              <Volume2 size={18} aria-hidden />
            </button>
            <div className="min-w-0">
              <p className="truncate font-display text-xl font-extrabold text-paper">{ex.word(lastFind)}</p>
              <p className="truncate text-xs text-paper-faint">{t("v2.explore.means", { es: lastFind.word.es })}</p>
            </div>
          </div>
        )}
        {all && (
          <button type="button" onClick={ex.startChallenge} className="btn-coral w-full py-3.5 text-base">
            <Headphones size={18} aria-hidden /> {t("v2.explore.startChallenge")}
          </button>
        )}
      </HudPanel>
    );
  }

  if (ex.phase === "challenge" && ex.target) {
    const wrong = ex.last && !ex.last.ok ? ex.finds.find((f) => f.key === ex.last?.key) : null;
    return (
      <HudPanel label={t("v2.explore.aria")}>
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-paper">{t("v2.explore.find")}</p>
          <span className="shrink-0 rounded-full bg-ink-700 px-2.5 py-1 text-xs font-bold text-paper-muted">{t("v2.explore.progress", { i: ex.index + 1, total })}</span>
        </div>
        <div className="mb-3 flex items-center gap-3">
          <button type="button" onClick={ex.replay} className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-coral text-ink-900 shadow-lg" aria-label={t("v2.explore.listen")}>
            <Volume2 size={24} aria-hidden />
          </button>
          {ex.hint ? (
            <p className="font-display text-2xl font-extrabold text-paper">{ex.word(ex.target)}</p>
          ) : (
            <button type="button" onClick={ex.showHint} className="flex items-center gap-1.5 rounded-full bg-ink-700 px-3 py-2 text-sm font-semibold text-paper-muted">
              <Eye size={15} aria-hidden /> {t("v2.explore.hint")}
            </button>
          )}
        </div>
        <p className={`min-h-[1.25rem] text-sm ${wrong ? "text-coral" : "text-mint"}`} aria-live="assertive">
          {wrong ? t("v2.explore.wrong", { w: ex.word(wrong) }) : ex.last?.ok && lastFind ? t("v2.explore.right", { w: ex.word(lastFind) }) : ""}
        </p>
      </HudPanel>
    );
  }

  return (
    <HudPanel label={t("v2.explore.aria")}>
      <p className="mb-1 text-center font-display text-2xl font-extrabold text-mint">{t("v2.explore.allFound")}</p>
      <p className="mb-4 text-center text-sm text-paper-muted">{t("v2.explore.result", { n: ex.firstTry, total })}</p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={onSave} disabled={saving || saved} className="btn-ghost py-3 text-sm">
          {saved ? (
            <>
              <Check size={16} aria-hidden /> {t("v2.explore.saved")}
            </>
          ) : (
            t("v2.explore.save")
          )}
        </button>
        <button type="button" onClick={onExit} className="btn-coral py-3 text-sm">
          {t("v2.explore.done")}
        </button>
      </div>
    </HudPanel>
  );
}
