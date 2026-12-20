import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { RotateCcw, Star, Trophy } from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import Maica from "../../Maica";
import Confetti from "../../Confetti";
import { maicaEmit } from "../../../lib/maicaBus";
import { playSound } from "../../../lib/gameSound";
import { awardXp } from "../../../lib/xp";
import { localDateISO } from "../../../lib/dates";
import { gameXp, saveBest, starsFor, type GameId } from "../../../lib/games";
import { useCountUp } from "../../../lib/useCountUp";
import { tFor } from "../../../i18n";
import { ArcadeStage, useArcade3D } from "./GameShell";

/**
 * Pantalla final con coreografía: primero las estrellas (una por una, con
 * sonido), después el XP que cuenta, y al final los botones. El XP de cada
 * juego se suma una vez por día.
 */
export default function GameResult({
  game,
  correct,
  total,
  score,
  onReplay,
}: {
  game: GameId;
  correct: number;
  total: number;
  /** Puntos del juego (si tiene puntaje propio); si no, se usan los aciertos. */
  score?: number;
  onReplay: () => void;
}) {
  const { profile } = useAuth();
  const t = tFor(profile?.learning_language);
  const percent = total > 0 ? Math.round((correct / total) * 100) : 0;
  const stars = starsFor(percent);
  const xp = gameXp(correct);
  const [shown, setShown] = useState(0);
  const [record, setRecord] = useState(false);
  const counted = useCountUp(shown >= stars ? xp : 0, 800);
  const done = useRef(false);
  const arcade = useArcade3D();

  useEffect(() => {
    if (done.current) return;
    done.current = true;
    setRecord(saveBest(game, score ?? correct));
    if (profile) {
      void awardXp(profile.id, {
        source: game === "pairs" ? "sound" : "review",
        refKey: `game:${game}:${localDateISO()}`,
        amount: xp,
        meta: { game, correct, total },
      });
    }
    // Estrellas una por una.
    const timers: ReturnType<typeof setTimeout>[] = [];
    for (let i = 1; i <= stars; i++) {
      timers.push(setTimeout(() => {
        setShown(i);
        playSound("brick");
      }, 350 * i));
    }
    timers.push(setTimeout(() => {
      setShown(stars);
      if (stars >= 2) maicaEmit("celebrate");
    }, 350 * stars + 300));
    return () => timers.forEach(clearTimeout);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const body = (
    <div className={arcade ? "relative text-center" : "card relative mx-auto max-w-sm animate-pop-in overflow-hidden p-7 text-center"} role="status">
      {stars >= 2 && shown >= stars && <Confetti pieces={28} spread={170} />}
      <Maica mood={stars >= 2 ? "celebrating" : stars === 1 ? "happy" : "thinking"} size={arcade ? "md" : "lg"} className="mx-auto" />
      <div className={`flex justify-center gap-2 ${arcade ? "my-1" : "my-3"}`} aria-label={t("games.stars", { n: stars })}>
        {[1, 2, 3].map((i) => (
          <Star
            key={i}
            size={arcade ? 30 : 38}
            aria-hidden
            className={i <= shown ? "animate-check-pop fill-gold-soft text-gold" : "text-ink-500"}
          />
        ))}
      </div>
      <p className="font-display text-2xl font-extrabold">{t(stars === 3 ? "games.perfect" : stars >= 1 ? "games.wellDone" : "games.keepGoing")}</p>
      <p className="mt-1 text-sm text-paper-muted">{t("games.summary", { correct, total })}</p>
      {score != null && <p className="mt-1 text-sm font-semibold">{t("games.points", { n: score })}</p>}
      {record && (
        <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-gold-soft px-3 py-1 text-xs font-bold text-ongold">
          <Trophy size={13} aria-hidden /> {t("games.record")}
        </p>
      )}
      <p className={`font-display font-extrabold text-coral tabular-nums ${arcade ? "mt-2 text-3xl" : "mt-4 text-4xl"}`}>+{counted} XP</p>
      <p className="mt-1 text-xs text-paper-faint">{t("games.xpOnce")}</p>
      <div className={`flex flex-col gap-2 ${arcade ? "mt-3" : "mt-6"}`}>
        <button type="button" className="btn-coral w-full" onClick={onReplay}>
          <RotateCcw size={16} aria-hidden /> {t("games.again")}
        </button>
        <Link to="/play" className="btn-ghost w-full">{t("games.otherGame")}</Link>
      </div>
    </div>
  );

  if (arcade) {
    return (
      <ArcadeStage game={game} title={t(`games.${game}.title`)} combo={stars * 3}>
        {body}
      </ArcadeStage>
    );
  }
  return body;
}
