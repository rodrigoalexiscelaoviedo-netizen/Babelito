import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { X, Zap } from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import { tFor } from "../../../i18n";
import JuiceZone from "./JuiceZone";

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
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col">
      <div className="mb-5 flex items-center gap-3">
        <Link to="/play" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-paper-muted hover:bg-ink-600 hover:text-paper" aria-label={t("games.exit")}>
          <X size={20} aria-hidden />
        </Link>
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
        {right ?? (
          <span className={`flex w-12 shrink-0 items-center justify-end gap-0.5 text-sm font-bold tabular-nums ${combo >= 3 ? "text-gold" : "text-paper-faint"}`} aria-label={t("games.combo", { n: combo })}>
            <Zap size={15} aria-hidden className={combo >= 3 ? "animate-check-pop" : ""} key={combo >= 3 ? combo : 0} />
            {combo}
          </span>
        )}
      </div>
      <h1 className="sr-only">{title}</h1>
      <JuiceZone results={results} combo={combo} className="flex flex-1 flex-col">
        {children}
      </JuiceZone>
    </div>
  );
}
