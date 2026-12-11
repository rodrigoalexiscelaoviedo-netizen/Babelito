import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import { detectiveRounds, tokenize } from "../../../lib/games";
import { maicaEmit } from "../../../lib/maicaBus";
import GameShell from "../../../components/v2/games/GameShell";
import GameResult from "../../../components/v2/games/GameResult";
import { tFor } from "../../../i18n";

/** Detective de errores: cada frase tiene un error típico; tocá la palabra que está mal. */
export default function Detective() {
  const { profile } = useAuth();
  const t = tFor(profile?.learning_language);
  const [seed, setSeed] = useState(0);
  const rounds = useMemo(() => detectiveRounds(6), [seed]); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [results, setResults] = useState<boolean[]>([]);
  const [combo, setCombo] = useState(0);

  function restart() {
    setSeed((s) => s + 1);
    setI(0);
    setPicked(null);
    setResults([]);
    setCombo(0);
  }

  const round = rounds[i];
  if (!round) {
    return <GameResult game="detective" correct={results.filter(Boolean).length} total={results.length} onReplay={restart} />;
  }
  const words = tokenize(round.text);

  function choose(k: number) {
    if (picked !== null) return;
    const ok = k === round.wrong;
    setPicked(k);
    setResults((r) => [...r, ok]);
    setCombo((c) => (ok ? c + 1 : 0));
    maicaEmit(ok ? "cheer" : "oops");
  }

  return (
    <GameShell title={t("games.detective.title")} total={rounds.length} results={results} combo={combo}>
      <p className="mb-6 flex items-center gap-2 text-paper-muted">
        <Search size={18} className="text-coral" aria-hidden /> {t("games.detective.prompt")}
      </p>
      <p className="mb-8 flex flex-wrap gap-x-1.5 gap-y-2 font-display text-2xl font-bold leading-snug">
        {words.map((w, k) => {
          const state = picked === null ? "" : k === round.wrong ? "culprit" : k === picked ? "wrong" : "";
          return (
            <button
              key={k}
              type="button"
              onClick={() => choose(k)}
              className={`rounded-lg px-1.5 py-0.5 transition-colors ${
                state === "culprit" ? "bg-rose/15 text-rose line-through decoration-2" : state === "wrong" ? "bg-ink-600" : "hover:bg-ink-600"
              }`}
            >
              {w}
            </button>
          );
        })}
      </p>
      {picked !== null && (
        <div className="mt-auto animate-fade-up">
          <div className={`mb-4 rounded-xl p-4 ${picked === round.wrong ? "bg-mint/10" : "bg-ink-700 ring-1 ring-ink-600"}`}>
            <p className="mb-1 font-semibold">{picked === round.wrong ? t("games.detective.caught") : t("games.detective.missed")}</p>
            <p className="text-sm">
              <span className="text-paper-muted">{t("games.detective.fix")} </span>
              <strong className="text-mint">{round.fix === "(nada)" ? t("games.detective.remove") : round.fix}</strong>
            </p>
            <p className="mt-1 text-sm text-paper-muted">{round.tip}</p>
          </div>
          <button type="button" className="btn-coral w-full" onClick={() => { setI((x) => x + 1); setPicked(null); }}>
            {t("games.next")}
          </button>
        </div>
      )}
    </GameShell>
  );
}
