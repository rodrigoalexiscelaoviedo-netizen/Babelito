import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { X, Zap } from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import { tFor } from "../../../i18n";
import { playCombo } from "../../../lib/gameSound";
import { haptic } from "../../Confetti";

const BIT_COLORS = ["rgb(var(--gold-soft))", "rgb(var(--mint))", "rgb(var(--coral))", "rgb(var(--paper))"];

interface Pop {
  id: number;
  x: number;
  y: number;
  ok: boolean;
  combo: number;
}

/**
 * La capa de "jugo": cuando entra un resultado nuevo, salen chispas desde el
 * último punto tocado, flota el +1 (o el combo) y, si fue error, la pantalla
 * tiembla un poco. Todo se apaga con prefers-reduced-motion.
 */
function useJuice(results: boolean[], combo: number) {
  const last = useRef({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
  const [pops, setPops] = useState<Pop[]>([]);
  const [shake, setShake] = useState(0);
  const seen = useRef(results.length);

  useEffect(() => {
    if (results.length <= seen.current) {
      seen.current = results.length;
      return;
    }
    seen.current = results.length;
    const ok = results[results.length - 1];
    const id = Date.now();
    setPops((p) => [...p, { id, x: last.current.x, y: last.current.y, ok, combo }]);
    if (ok) {
      playCombo(combo);
      haptic(combo >= 3 ? [12, 30, 12] : 12);
    } else {
      setShake((s) => s + 1);
      haptic([30, 40, 30]);
    }
    const tm = window.setTimeout(() => setPops((p) => p.filter((x) => x.id !== id)), 950);
    return () => window.clearTimeout(tm);
  }, [results, combo]);

  const track = (e: React.PointerEvent) => {
    last.current = { x: e.clientX, y: e.clientY };
  };
  return { pops, shake, track };
}

function PopView({ pop, t }: { pop: Pop; t: (k: string, o?: Record<string, unknown>) => string }) {
  const bits = pop.ok ? 12 : 0;
  return (
    <>
      <div className="juice-flash" style={{ boxShadow: `inset 0 0 0 6px rgb(var(${pop.ok ? "--mint" : "--rose"}) / 0.55)` }} aria-hidden />
      {Array.from({ length: bits }, (_, i) => {
        const a = (i / bits) * Math.PI * 2 + (pop.id % 7) * 0.3;
        const r = 62 + ((i * 37) % 36);
        return (
          <span
            key={i}
            className="juice-bit"
            aria-hidden
            style={{
              left: pop.x,
              top: pop.y,
              background: BIT_COLORS[i % BIT_COLORS.length],
              ["--dx" as string]: `${Math.cos(a) * r}px`,
              ["--dy" as string]: `${Math.sin(a) * r - 18}px`,
              ["--rot" as string]: `${(i % 2 ? 1 : -1) * 220}deg`,
            }}
          />
        );
      })}
      {pop.ok && (
        <span className={`juice-float font-display font-extrabold ${pop.combo >= 3 ? "text-xl text-gold" : "text-lg text-mint"}`} style={{ left: pop.x, top: pop.y }} aria-hidden>
          {pop.combo >= 3 ? t("games.comboPop", { n: pop.combo }) : "+1"}
        </span>
      )}
    </>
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
  const { pops, shake, track } = useJuice(results, combo);
  const shakeRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = shakeRef.current;
    if (!el || !shake) return;
    // Reinicia la animación sin remontar el juego.
    el.classList.remove("juice-shake");
    void el.offsetWidth;
    el.classList.add("juice-shake");
  }, [shake]);
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col" onPointerDownCapture={track}>
      {pops.map((p) => (
        <PopView key={p.id} pop={p} t={t} />
      ))}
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
      <div ref={shakeRef} className="flex flex-1 flex-col">
        {children}
      </div>
    </div>
  );
}
