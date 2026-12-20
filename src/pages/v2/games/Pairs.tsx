import { useMemo, useState } from "react";
import { Ear, Volume2 } from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import { pairRounds } from "../../../lib/games";
import { maicaEmit } from "../../../lib/maicaBus";
import { speak } from "../../../lib/speech";
import { useVoicePrefs } from "../../../lib/useVoicePrefs";
import GameShell, { ArcadeStage, useArcade3D } from "../../../components/v2/games/GameShell";
import GameResult from "../../../components/v2/games/GameResult";
import { tFor } from "../../../i18n";

/** Pares mínimos: suena "ship" o "sheep" y tocás la que oíste. */
export default function Pairs() {
  const { profile } = useAuth();
  const t = tFor(profile?.learning_language);
  const arcade = useArcade3D();
  const voice = useVoicePrefs();
  const [seed, setSeed] = useState(0);
  const rounds = useMemo(() => pairRounds(10), [seed]); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<null | "a" | "b">(null);
  const [results, setResults] = useState<boolean[]>([]);
  const [combo, setCombo] = useState(0);
  const [started, setStarted] = useState(false);

  const round = rounds[i];
  const play = (word: string, slow = false) =>
    speak(word, { voiceName: voice.voiceName ?? undefined, rate: slow ? 0.7 : voice.voiceRate, lang: voice.voiceAccent });

  function restart() {
    setSeed((s) => s + 1);
    setI(0);
    setPicked(null);
    setResults([]);
    setCombo(0);
    setStarted(false);
  }

  if (!started) {
    const intro = (
      <div className={arcade ? "text-center" : "mx-auto max-w-sm pt-6 text-center"}>
        <Ear size={44} className="mx-auto mb-3 text-coral" aria-hidden />
        <h1 className="page-title mb-2">{t("games.pairs.title")}</h1>
        <p className="mb-6 text-paper-muted">{t("games.pairs.intro")}</p>
        <button
          type="button"
          className="btn-coral w-full py-4"
          onClick={() => {
            setStarted(true);
            if (round) play(round.pair[round.said]);
          }}
        >
          {t("games.go")}
        </button>
      </div>
    );
    return arcade ? <ArcadeStage title={t("games.pairs.title")}>{intro}</ArcadeStage> : intro;
  }

  if (!round) {
    return <GameResult game="pairs" correct={results.filter(Boolean).length} total={results.length} onReplay={restart} />;
  }

  const word = round.pair[round.said];

  function choose(side: "a" | "b") {
    if (picked) return;
    const ok = side === round.said;
    setPicked(side);
    setResults((r) => [...r, ok]);
    setCombo((c) => (ok ? c + 1 : 0));
    maicaEmit(ok ? "cheer" : "oops");
  }

  function next() {
    const n = rounds[i + 1];
    setI((x) => x + 1);
    setPicked(null);
    if (n) setTimeout(() => play(n.pair[n.said]), 150);
  }

  return (
    <GameShell title={t("games.pairs.title")} total={rounds.length} results={results} combo={combo}>
      <p className="mb-4 text-center text-paper-muted">{t("games.pairs.prompt")}</p>
      <div className="mb-8 flex justify-center gap-3">
        <button type="button" onClick={() => play(word)} className="grid h-24 w-24 place-items-center rounded-full bg-coral text-ink-900 shadow-[var(--btn-coral-shadow)] active:scale-95" aria-label={t("games.listen")}>
          <Volume2 size={40} aria-hidden />
        </button>
        <button type="button" onClick={() => play(word, true)} className="self-end rounded-full bg-ink-600 px-3 py-1.5 text-xs font-semibold text-paper-muted hover:text-paper">
          {t("games.slow")}
        </button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {(["a", "b"] as const).map((side) => {
          const isSaid = side === round.said;
          const state = picked ? (isSaid ? "right" : side === picked ? "wrong" : "") : "";
          return (
            <button
              key={side}
              type="button"
              onClick={() => choose(side)}
              className={`rounded-2xl px-3 py-6 text-center ring-1 transition-colors active:scale-[0.98] ${
                state === "right" ? "bg-mint text-ink-900 ring-mint" : state === "wrong" ? "bg-rose/15 text-rose ring-2 ring-rose" : "bg-ink-700 ring-ink-500 hover:ring-coral"
              }`}
            >
              <span className="block font-display text-2xl font-extrabold">{round.pair[side]}</span>
              <span className="mt-1 block text-xs opacity-80">{side === "a" ? round.pair.soundA : round.pair.soundB}</span>
            </button>
          );
        })}
      </div>
      {picked && (
        <div className="mt-6 grid animate-fade-up grid-cols-2 gap-2">
          <button type="button" className="btn-ghost" onClick={() => play(round.pair[picked === "a" ? "b" : "a"])}>
            {t("games.pairs.hearOther")}
          </button>
          <button type="button" className="btn-coral" onClick={next}>{t("games.next")}</button>
        </div>
      )}
    </GameShell>
  );
}
