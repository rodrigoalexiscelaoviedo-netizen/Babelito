import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { useUiVersion } from "../../../lib/uiVersion";
import { canWebGL } from "../world/useWorldTheme";
import { SCREEN, wasSeated, type CabinetHit } from "../world/cabinetLayout";
import { X, Zap } from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import { tFor } from "../../../i18n";
import JuiceZone from "./JuiceZone";

const CabinetView = lazy(() => import("../world/CabinetView"));
const CABINET_COLOR = { builder: "cobalt", speed: "gold", pairs: "cobaltLight", detective: "mint" } as const;

/** true cuando el juego se juega delante de la máquina 3D (versión nueva con WebGL). */
export function useArcade3D(): boolean {
  const v2 = useUiVersion() === "v2";
  const [webgl] = useState(canWebGL);
  return v2 && webgl;
}

/**
 * La máquina del arcade a pantalla completa con `children` sobre su pantalla.
 * Sirve para el inicio y el final de cada juego; la partida usa el mismo marco
 * con la barra de progreso (GameShell).
 */
export function ArcadeStage({ game, title, hit = null, combo = 0, header, children }: { game?: string; title: string; hit?: CabinetHit | null; combo?: number; header?: ReactNode; children: ReactNode }) {
  const { profile } = useAuth();
  const t = tFor(profile?.learning_language);
  const params = useParams();
  const id = game ?? params.game;
  const [seated] = useState(wasSeated);
  return (
    <div className="world-sky fixed inset-0 z-[60] overflow-hidden">
      <Suspense fallback={null}>
        <CabinetView color={CABINET_COLOR[id as keyof typeof CABINET_COLOR] ?? "cobalt"} title={title} hit={hit} combo={combo} label={t("games.cabinetLabel", { g: title })} />
      </Suspense>
      <header className="absolute inset-x-0 top-0 z-30 flex items-center gap-3 px-3 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <Link to="/play" className="hud-chip grid h-10 w-10 shrink-0 place-items-center rounded-full" aria-label={t("games.exit")}>
          <X size={20} aria-hidden />
        </Link>
        {header}
      </header>
      <div
        className="arcade-screen animate-screen-on absolute z-20 overflow-y-auto overscroll-contain rounded-xl bg-ink-900 p-4"
        style={{ animationDelay: seated ? "0s" : undefined, top: `${SCREEN.top * 100}%`, bottom: `${SCREEN.bottom * 100}%`, left: `${SCREEN.side * 100}%`, right: `${SCREEN.side * 100}%` }}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * Marco común de los juegos: salir, el avance como fila de ladrillos y el combo.
 * `results` marca cada ronda jugada (true acierto, false error).
 */
export default function GameShell({
  title,
  total,
  results,
  combo = 0,
  right,
  children,
}: {
  title: string;
  total: number;
  results: boolean[];
  combo?: number;
  right?: ReactNode;
  children: ReactNode;
}) {
  const { profile } = useAuth();
  const t = tFor(profile?.learning_language);
  const { game } = useParams();
  const arcade = useArcade3D();
  // La máquina reacciona a cada ronda nueva.
  const [hit, setHit] = useState<CabinetHit | null>(null);
  const seen = useRef(results.length);
  useEffect(() => {
    const grew = results.length > seen.current;
    seen.current = results.length;
    if (!grew) return;
    const ok = results[results.length - 1];
    const id = window.setTimeout(() => setHit((h) => ({ ok, n: (h?.n ?? 0) + 1 })), 0);
    return () => window.clearTimeout(id);
  }, [results]);

  const bricks = (
    <div className="flex min-w-0 flex-1 gap-1" role="progressbar" aria-label={title} aria-valuemin={0} aria-valuemax={total} aria-valuenow={results.length}>
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={`h-2.5 flex-1 rounded-sm ${
            i < results.length ? (results[i] ? "brick-set bg-coral" : "bg-rose/70") : i === results.length ? "bg-ink-500" : "bg-ink-600"
          }`}
        />
      ))}
    </div>
  );
  const comboChip = right ?? (
    <span className={`flex w-12 shrink-0 items-center justify-end gap-0.5 text-sm font-bold tabular-nums ${combo >= 3 ? "text-gold" : "text-paper-faint"}`} aria-label={t("games.combo", { n: combo })}>
      <Zap size={15} aria-hidden className={combo >= 3 ? "animate-check-pop" : ""} key={combo >= 3 ? combo : 0} />
      {combo}
    </span>
  );

  // Versión nueva con 3D: juegas de pie delante de la máquina del arcade.
  if (arcade) {
    return (
      <ArcadeStage
        game={game}
        title={title}
        hit={hit}
        combo={combo}
        header={
          <>
            <div className="hud-chip flex min-w-0 flex-1 items-center gap-2 rounded-full px-3 py-2.5">{bricks}</div>
            <span className="hud-chip shrink-0 rounded-full px-2 py-2">{comboChip}</span>
          </>
        }
      >
        <h1 className="sr-only">{title}</h1>
        <JuiceZone results={results} combo={combo} className="flex min-h-full flex-col">
          {children}
        </JuiceZone>
      </ArcadeStage>
    );
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col">
      <div className="mb-5 flex items-center gap-3">
        <Link to="/play" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-paper-muted hover:bg-ink-600 hover:text-paper" aria-label={t("games.exit")}>
          <X size={20} aria-hidden />
        </Link>
        {bricks}
        {comboChip}
      </div>
      <h1 className="sr-only">{title}</h1>
      <JuiceZone results={results} combo={combo} className="flex flex-1 flex-col">
        {children}
      </JuiceZone>
    </div>
  );
}
