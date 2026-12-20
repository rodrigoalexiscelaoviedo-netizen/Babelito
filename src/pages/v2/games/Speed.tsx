import { useEffect, useMemo, useState } from "react";
import { Timer } from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import { SITUATIONS } from "../../../lib/situationsData";
import { bestScore, comboMultiplier, situationsUpTo, speedRounds } from "../../../lib/games";
import { maicaEmit } from "../../../lib/maicaBus";
import GameShell, { ArcadeStage, useArcade3D } from "../../../components/v2/games/GameShell";
import GameResult from "../../../components/v2/games/GameResult";
import { tFor } from "../../../i18n";

const SECONDS = 60;

/** 60 segundos: ves la expresión y elegís qué significa. El combo multiplica los puntos. */
export default function Speed() {
  const { profile } = useAuth();
  const t = tFor(profile?.learning_language);
  const arcade = useArcade3D();
  const [seed, setSeed] = useState(0);
  const rounds = useMemo(() => speedRounds(situationsUpTo(SITUATIONS, profile?.current_level as never), 60), [seed, profile?.current_level]); // eslint-disable-line react-hooks/exhaustive-deps
  const [started, setStarted] = useState(false);
  const [left, setLeft] = useState(SECONDS);
  const [i, setI] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);
  const [combo, setCombo] = useState(0);
  const [score, setScore] = useState(0);
  const [flash, setFlash] = useState<null | { idx: number; ok: boolean }>(null);
  const over = started && (left <= 0 || i >= rounds.length);

  useEffect(() => {
    if (!started || over) return;
    const id = setInterval(() => setLeft((s) => s - 1), 1000);
    return () => clearInterval(id);
  }, [started, over]);

  function restart() {
    setSeed((s) => s + 1);
    setStarted(false);
    setLeft(SECONDS);
    setI(0);
    setResults([]);
    setCombo(0);
    setScore(0);
  }

  if (!started) {
    const intro = (
      <div className={arcade ? "text-center" : "mx-auto max-w-sm pt-6 text-center"}>
        <Timer size={44} className="mx-auto mb-3 text-coral" aria-hidden />
        <h1 className="page-title mb-2">{t("games.speed.title")}</h1>
        <p className="mb-2 text-paper-muted">{t("games.speed.intro")}</p>
        <p className="mb-6 text-sm text-paper-faint">{t("games.best", { n: bestScore("speed") })}</p>
        <button type="button" className="btn-coral w-full py-4" onClick={() => setStarted(true)} disabled={rounds.length === 0}>
          {t("games.go")}
        </button>
      </div>
    );
    return arcade ? <ArcadeStage title={t("games.speed.title")}>{intro}</ArcadeStage> : intro;
  }

  if (over) {
    return <GameResult game="speed" correct={results.filter(Boolean).length} total={results.length} score={score} onReplay={restart} />;
  }

  const round = rounds[i];

  function answer(idx: number) {
    if (flash) return;
    const ok = idx === round.correct;
    const nextCombo = ok ? combo + 1 : 0;
    setCombo(nextCombo);
    if (ok) setScore((s) => s + 10 * comboMultiplier(nextCombo));
    setResults((r) => [...r, ok]);
    setFlash({ idx, ok });
    maicaEmit(ok ? "cheer" : "oops");
    setTimeout(() => {
      setFlash(null);
      setI((x) => x + 1);
    }, ok ? 280 : 700);
  }

  const mult = comboMultiplier(combo);
  // La barra muestra los últimos 10 resultados para que no se haga infinita.
  const recent = results.slice(-10);

  return (
    <GameShell
      title={t("games.speed.title")}
      total={10}
      results={recent.length === 10 ? [] : recent}
      right={
        <span className={`w-14 shrink-0 text-right font-display text-lg font-extrabold tabular-nums ${left <= 10 ? "text-rose" : "text-paper"}`} aria-live="off">
          {left}s
        </span>
      }
    >
      <div className="mb-6 flex items-center justify-between text-sm">
        <span className="font-semibold tabular-nums">{t("games.points", { n: score })}</span>
        {mult > 1 && <span key={mult} className="animate-check-pop rounded-full bg-gold-soft px-2.5 py-0.5 font-bold text-ongold">x{mult}</span>}
      </div>
      <p className="mb-8 text-center font-display text-3xl font-extrabold leading-tight" key={i}>
        <span className="inline-block animate-pop-in">{round.prompt}</span>
      </p>
      <div className="grid gap-2.5">
        {round.options.map((o, idx) => {
          const state = flash && (idx === round.correct ? "right" : idx === flash.idx ? "wrong" : "");
          return (
            <button
              key={idx}
              type="button"
              onClick={() => answer(idx)}
              className={`rounded-xl px-4 py-3.5 text-left font-semibold ring-1 transition-colors active:scale-[0.98] ${
                state === "right" ? "bg-mint text-ink-900 ring-mint" : state === "wrong" ? "bg-rose/15 text-rose ring-2 ring-rose" : "bg-ink-700 ring-ink-500 hover:ring-coral"
              }`}
            >
              {o}
            </button>
          );
        })}
      </div>
    </GameShell>
  );
}
