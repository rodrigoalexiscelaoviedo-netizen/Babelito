import { lazy, Suspense, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Blocks, Ear, Search, Timer, Trophy } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { bestScore, type GameId } from "../../lib/games";
import { playSound } from "../../lib/gameSound";
import { tFor } from "../../i18n";
import { canWebGL } from "../../components/v2/world/useWorldTheme";

const ArcadeScene = lazy(() => import("../../components/v2/world/WorldScenes").then((m) => ({ default: m.ArcadeScene })));

const GAMES: Array<{ id: GameId; icon: typeof Blocks; tone: string; minutes: number }> = [
  { id: "builder", icon: Blocks, tone: "bg-coral text-ink-900", minutes: 3 },
  { id: "speed", icon: Timer, tone: "bg-gold-soft text-ongold", minutes: 1 },
  { id: "pairs", icon: Ear, tone: "bg-sky text-ink-900", minutes: 2 },
  { id: "detective", icon: Search, tone: "bg-mint text-ink-900", minutes: 3 },
];

/** Juegos cortos para practicar en un rato libre. */
export default function Play() {
  const { profile } = useAuth();
  const t = tFor(profile?.learning_language);
  const [first, ...rest] = GAMES;
  const navigate = useNavigate();
  const [webgl] = useState(canWebGL);

  return (
    <div className="mx-auto max-w-xl">
      <p className="eyebrow mb-1">{t("games.eyebrow")}</p>
      <h1 className="page-title mb-1">{t("games.title")}</h1>
      <p className="mb-4 text-paper-muted">{t("games.subtitle")}</p>

      {webgl && (
        <section className="world-sky relative -mx-4 mb-5 overflow-hidden sm:mx-0 sm:rounded-3xl">
          <Suspense fallback={<div style={{ height: 300 }} />}>
            <ArcadeScene games={GAMES.map((g) => g.id)} onOpen={(id) => navigate(`/play/${id}`)} height={300} label={t("games.arcadeLabel")} />
          </Suspense>
          <p className="pointer-events-none absolute bottom-3 left-4 rounded-full bg-ink-900/70 px-3 py-1 text-xs font-semibold text-paper-muted backdrop-blur-sm">{t("games.arcadeHint")}</p>
        </section>
      )}

      <Link
        to={`/play/${first.id}`}
        onClick={() => playSound("tap")}
        className="mb-4 block overflow-hidden rounded-2xl bg-coral p-6 text-ink-900 shadow-[var(--btn-coral-shadow)] transition-transform active:scale-[0.99]"
      >
        <div className="mb-6 flex gap-1.5" aria-hidden>
          {["Can", "I", "pay", "by", "card?"].map((w, k) => (
            <span key={w} className="word-brick rounded-md bg-ink-900/15 px-2.5 py-1.5 text-sm font-bold" style={{ ["--d" as string]: `${k * 0.08}s` }}>
              {w}
            </span>
          ))}
        </div>
        <p className="font-display text-2xl font-extrabold">{t("games.builder.title")}</p>
        <p className="mt-1 text-sm opacity-80">{t("games.builder.blurb")}</p>
      </Link>

      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {rest.map((g) => {
          const Icon = g.icon;
          const best = bestScore(g.id);
          return (
            <li key={g.id}>
              <Link
                to={`/play/${g.id}`}
                onClick={() => playSound("tap")}
                className="card card-interactive flex h-full items-center gap-4 p-4 sm:flex-col sm:items-start"
              >
                <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${g.tone}`}>
                  <Icon size={24} aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-base font-bold">{t(`games.${g.id}.title`)}</span>
                  <span className="block text-xs text-paper-muted">{t(`games.${g.id}.blurb`)}</span>
                  {best > 0 && (
                    <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-gold">
                      <Trophy size={12} aria-hidden /> {best}
                    </span>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
