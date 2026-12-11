import type { Level } from "../../lib/types";
import { LEVELS } from "../../lib/leveling";

const BRICKS = 6;

/**
 * La torre de niveles: un piso por nivel (A1 abajo, C1 arriba). Los pisos
 * superados son macizos, el actual se va llenando de ladrillos según la
 * evidencia para subir, y los que faltan son solo el contorno.
 */
export default function Tower({ level, percent, className = "" }: { level: Level; percent: number; className?: string }) {
  const current = LEVELS.indexOf(level);
  const filled = Math.round((Math.max(0, Math.min(100, percent)) / 100) * BRICKS);
  const floors = [...LEVELS].reverse();

  return (
    <div className={`flex flex-col items-center gap-1 ${className}`} role="img" aria-label={`Tower: floor ${level}, ${Math.round(percent)}% to the next floor`}>
      {/* Bandera en la cima */}
      <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden className="text-gold">
        <path d="M5 21V3" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M6 3h12l-3 4 3 4H6z" fill="currentColor" />
      </svg>
      {floors.map((lv, i) => {
        const idx = LEVELS.indexOf(lv);
        const width = 62 + i * 9; // más ancha abajo
        const state = idx < current ? "done" : idx === current ? "current" : "todo";
        return (
          <div key={lv} className="flex items-center gap-2" style={{ width: `${width}%` }}>
            <div
              className={`relative flex h-9 flex-1 items-center justify-center overflow-hidden rounded-md ${
                state === "done"
                  ? "bg-coral text-ink-900 shadow-[3px_3px_0_rgb(var(--coral-deep))]"
                  : state === "current"
                  ? "bg-ink-700 ring-2 ring-coral"
                  : "border-2 border-dashed border-ink-500 text-paper-faint"
              }`}
            >
              {state === "current" && (
                <div className="absolute inset-0 flex gap-[3px] p-[3px]" aria-hidden>
                  {Array.from({ length: BRICKS }, (_, b) => (
                    <span
                      key={b}
                      className={`flex-1 rounded-[3px] ${b < filled ? "brick-set bg-gold-soft" : "bg-ink-600"}`}
                      style={b < filled ? { animationDelay: `${b * 90}ms` } : undefined}
                    />
                  ))}
                </div>
              )}
              <span className={`relative font-display text-sm font-extrabold ${state === "current" ? "rounded bg-ink-700/90 px-1.5 text-paper" : ""}`}>{lv}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
