import { useMemo, useState } from "react";
import { Check, Volume2 } from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import { SITUATIONS } from "../../../lib/situationsData";
import { builderRounds, situationsUpTo } from "../../../lib/games";
import { maicaEmit } from "../../../lib/maicaBus";
import { playSound } from "../../../lib/gameSound";
import { speak } from "../../../lib/speech";
import { useVoicePrefs } from "../../../lib/useVoicePrefs";
import GameShell from "../../../components/v2/games/GameShell";
import GameResult from "../../../components/v2/games/GameResult";
import { tFor } from "../../../i18n";

/**
 * Construye la frase: la frase en español arriba y sus palabras como ladrillos
 * mezclados. Se tocan en orden para levantarla; tocar uno puesto lo devuelve.
 */
export default function Builder() {
  const { profile } = useAuth();
  const t = tFor(profile?.learning_language);
  const voice = useVoicePrefs();
  const [seed, setSeed] = useState(0);
  const rounds = useMemo(() => builderRounds(situationsUpTo(SITUATIONS, profile?.current_level as never), 6), [seed, profile?.current_level]); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0);
  const [placed, setPlaced] = useState<number[]>([]); // índices de bricks
  const [checked, setChecked] = useState<null | boolean>(null);
  const [results, setResults] = useState<boolean[]>([]);
  const [combo, setCombo] = useState(0);

  const round = rounds[i];
  const say = (text: string) => speak(text, { voiceName: voice.voiceName ?? undefined, rate: voice.voiceRate, lang: voice.voiceAccent });

  function restart() {
    setSeed((s) => s + 1);
    setI(0);
    setPlaced([]);
    setChecked(null);
    setResults([]);
    setCombo(0);
  }

  if (!round) {
    if (results.length === 0) return <p className="text-paper-muted">{t("games.noContent")}</p>;
    return <GameResult game="builder" correct={results.filter(Boolean).length} total={results.length} onReplay={restart} />;
  }

  function place(b: number) {
    if (checked !== null || placed.includes(b)) return;
    playSound("brick");
    const next = [...placed, b];
    setPlaced(next);
    if (next.length === round.bricks.length) {
      const ok = next.map((k) => round.bricks[k]).join(" ") === round.answer.join(" ");
      setChecked(ok);
      setResults((r) => [...r, ok]);
      setCombo((c) => (ok ? c + 1 : 0));
      maicaEmit(ok ? "cheer" : "oops");
      if (ok) say(round.answer.join(" "));
    }
  }

  function unplace(pos: number) {
    if (checked !== null) return;
    playSound("tap");
    setPlaced((p) => p.filter((_, k) => k !== pos));
  }

  function next() {
    setI((x) => x + 1);
    setPlaced([]);
    setChecked(null);
  }

  return (
    <GameShell title={t("games.builder.title")} total={rounds.length} results={results} combo={combo}>
      <p className="eyebrow mb-2">{t("games.builder.prompt")}</p>
      <p className="mb-6 font-display text-2xl font-extrabold leading-tight">{round.phrase.es}</p>

      {/* La frase que se levanta */}
      <div
        className={`mb-6 flex min-h-[7.5rem] flex-wrap content-start gap-2 rounded-2xl border-2 border-dashed p-3 transition-colors ${
          checked === true ? "border-mint bg-mint/10" : checked === false ? "border-rose bg-rose/5" : "border-ink-500"
        }`}
        aria-live="polite"
      >
        {placed.map((b, pos) => (
          <button
            key={`${b}-${pos}`}
            type="button"
            onClick={() => unplace(pos)}
            className="word-brick rounded-lg bg-coral px-3 py-2 font-semibold text-ink-900"
          >
            {round.bricks[b]}
          </button>
        ))}
      </div>

      {checked === null ? (
        <div className="flex flex-wrap justify-center gap-2">
          {round.bricks.map((w, b) => (
            <button
              key={b}
              type="button"
              onClick={() => place(b)}
              disabled={placed.includes(b)}
              className={`rounded-lg px-3 py-2 font-semibold ring-1 transition-[opacity,transform] duration-150 active:scale-95 ${
                placed.includes(b) ? "opacity-0" : "bg-ink-700 ring-ink-500 hover:ring-coral"
              }`}
            >
              {w}
            </button>
          ))}
        </div>
      ) : (
        <div className="mt-auto animate-fade-up">
          {!checked && (
            <p className="mb-2 text-sm">
              <span className="text-paper-muted">{t("games.correctWas")} </span>
              <strong>{round.answer.join(" ")}</strong>
            </p>
          )}
          <div className="flex gap-2">
            <button type="button" className="btn-ghost" onClick={() => say(round.answer.join(" "))} aria-label={t("games.listen")}>
              <Volume2 size={18} aria-hidden />
            </button>
            <button type="button" className={`${checked ? "btn-mint" : "btn-coral"} flex-1`} onClick={next}>
              {checked && <Check size={18} aria-hidden />} {t("games.next")}
            </button>
          </div>
        </div>
      )}
    </GameShell>
  );
}
